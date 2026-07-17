import type { Server } from 'node:http'
import type { Socket } from 'node:net'
import type { RequestHandler } from 'express'

export interface ShutdownResult {
  /** true if the grace period elapsed before in-flight requests drained. */
  forced: boolean
  /** Errors thrown by cleanup hooks — collected, never fatal. */
  hookErrors: Error[]
}

export interface ShutdownManager {
  shutdown(): Promise<ShutdownResult>
  readonly isShuttingDown: boolean
  onCleanup(fn: () => Promise<void>): void
  track: RequestHandler
}

export interface ShutdownOptions {
  gracePeriodMs: number
  onCleanup?: Array<() => Promise<void>>
}

/** Counts requests currently being served and notifies when the count hits 0. */
interface InFlightTracker {
  readonly count: number
  middleware: RequestHandler
  /** Register a one-shot callback fired the next time count reaches 0. */
  onIdle(fn: () => void): void
  offIdle(fn: () => void): void
}

function createTracker(options: {
  isShuttingDown: () => boolean
  busy: WeakSet<Socket>
}): InFlightTracker {
  let count = 0
  const idleWaiters = new Set<() => void>()

  function notifyIfIdle(): void {
    if (count === 0 && idleWaiters.size > 0) {
      for (const fn of [...idleWaiters]) fn()
    }
  }

  const middleware: RequestHandler = (req, res, next) => {
    count += 1
    const socket = req.socket
    options.busy.add(socket)
    // 'close' (not just 'finish') fires for successful, aborted, and errored
    // responses alike — so the counter can never get stuck above zero.
    res.once('close', () => {
      count -= 1
      options.busy.delete(socket)
      // Once draining, a finished keep-alive socket must be destroyed or it
      // holds the event loop open and server.close() never completes.
      if (options.isShuttingDown()) socket.destroy()
      notifyIfIdle()
    })
    next()
  }

  return {
    get count() {
      return count
    },
    middleware,
    onIdle(fn) {
      idleWaiters.add(fn)
    },
    offIdle(fn) {
      idleWaiters.delete(fn)
    },
  }
}

/**
 * Orchestrate graceful shutdown of an http.Server. See README.md for the
 * full sequence and semantics. Does not call process.exit.
 */
export function createShutdownManager(
  server: Server,
  options: ShutdownOptions,
): ShutdownManager {
  let shuttingDown = false
  let shutdownPromise: Promise<ShutdownResult> | undefined
  const hooks: Array<() => Promise<void>> = [...(options.onCleanup ?? [])]

  // Track live sockets so idle keep-alive connections can be destroyed —
  // otherwise server.close() waits forever on a browser holding one open.
  const sockets = new Set<Socket>()
  const busy = new WeakSet<Socket>()
  server.on('connection', (socket: Socket) => {
    sockets.add(socket)
    socket.once('close', () => sockets.delete(socket))
  })

  const tracker = createTracker({ isShuttingDown: () => shuttingDown, busy })

  function closeServer(): Promise<void> {
    return new Promise((resolve) => {
      server.close(() => resolve())
      // Idle (non-busy) sockets can go now; busy ones finish during the drain.
      for (const socket of sockets) {
        if (!busy.has(socket)) socket.destroy()
      }
    })
  }

  /** Wait for in-flight to reach zero, capped at gracePeriodMs. Resolves the
   *  `forced` flag and never leaves a dangling timer. */
  function drainWithGrace(): Promise<boolean> {
    if (tracker.count === 0) return Promise.resolve(false)
    return new Promise<boolean>((resolve) => {
      const onIdle = (): void => {
        cleanup()
        resolve(false)
      }
      const timer = setTimeout(() => {
        cleanup()
        resolve(true)
      }, options.gracePeriodMs)
      function cleanup(): void {
        clearTimeout(timer)
        tracker.offIdle(onIdle)
      }
      tracker.onIdle(onIdle)
    })
  }

  async function runShutdown(): Promise<ShutdownResult> {
    shuttingDown = true // health flips to 503 immediately

    const closed = closeServer() // stop accepting; free idle sockets
    const forced = await drainWithGrace()

    if (forced) {
      // Grace expired: cut the remaining in-flight sockets so we can exit.
      for (const socket of sockets) socket.destroy()
    }
    await closed

    // Cleanup hooks LIFO (like `defer`); a failing hook is collected, not fatal.
    const hookErrors: Error[] = []
    for (const hook of [...hooks].reverse()) {
      try {
        await hook()
      } catch (err) {
        hookErrors.push(err instanceof Error ? err : new Error(String(err)))
      }
    }

    return { forced, hookErrors }
  }

  return {
    shutdown() {
      // Idempotent: the sequence runs once; every caller gets the same promise.
      shutdownPromise ??= runShutdown()
      return shutdownPromise
    },
    get isShuttingDown() {
      return shuttingDown
    },
    onCleanup(fn) {
      hooks.push(fn)
    },
    track: tracker.middleware,
  }
}

/**
 * Standalone in-flight tracking middleware with its own counter. The manager
 * wires its own via `manager.track` (so shutdown can see the count without any
 * global mutable state); this factory exists for the documented signature.
 */
export function trackInFlight(): RequestHandler {
  let count = 0
  return (_req, res, next) => {
    count += 1
    res.once('close', () => {
      count -= 1
    })
    next()
  }
}

/** 200 { status: 'ok' } normally; 503 { status: 'draining' } once shutting down. */
export function healthHandler(manager: ShutdownManager): RequestHandler {
  return (_req, res) => {
    if (manager.isShuttingDown) {
      res.status(503).json({ status: 'draining' })
      return
    }
    res.status(200).json({ status: 'ok' })
  }
}
