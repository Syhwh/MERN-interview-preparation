import { createServer, type RequestListener, type Server } from 'node:http'
import type { AddressInfo, Socket } from 'node:net'

export interface StartedServer {
  server: Server
  port: number
  url: string
}

export interface ConnectionTracker {
  /** Live connection count: sockets opened but not yet closed. */
  count(): number
  /** Force-close every tracked socket (used to break keep-alive during shutdown). */
  destroyAll(): void
}

/**
 * Wrap `http.createServer(app).listen(port)` in a promise that resolves once
 * the server is actually accepting connections. Pass `port = 0` (the default)
 * for an OS-assigned ephemeral port, then read the real port back from
 * `server.address()`.
 */
export function startServer(app: RequestListener, port = 0): Promise<StartedServer> {
  return new Promise((resolve, reject) => {
    const server = createServer(app)
    // A bind failure (port in use, permission denied) surfaces as 'error'
    // BEFORE 'listening' — reject on it, then detach so a later runtime error
    // isn't swallowed by an already-settled promise.
    const onError = (err: Error): void => reject(err)
    server.once('error', onError)
    server.listen(port, () => {
      server.removeListener('error', onError)
      // address() is only meaningful after 'listening'; with port 0 it now
      // holds the concrete ephemeral port the OS chose.
      const { port: boundPort } = server.address() as AddressInfo
      resolve({ server, port: boundPort, url: `http://127.0.0.1:${boundPort}` })
    })
  })
}

/**
 * Promisified `server.close()`. Resolves once the server has stopped listening
 * AND all existing connections have finished. Rejects with the callback error
 * (`ERR_SERVER_NOT_RUNNING`) if the server was not listening.
 */
export function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) reject(err)
      else resolve()
    })
  })
}

/**
 * Maintain a live count of open connections on `server` and expose a way to
 * destroy them all. `'connection'` increments; each socket's own `'close'`
 * decrements — so the count reflects sockets currently held open (including
 * idle keep-alive sockets that `server.close()` would otherwise wait on).
 */
export function trackConnections(server: Server): ConnectionTracker {
  const sockets = new Set<Socket>()
  server.on('connection', (socket: Socket) => {
    sockets.add(socket)
    // 'close' fires for graceful ends, resets, and destroys alike, so the set
    // never keeps a dead socket — the count cannot get stuck above zero.
    socket.once('close', () => {
      sockets.delete(socket)
    })
  })
  return {
    count: () => sockets.size,
    destroyAll: () => {
      for (const socket of sockets) socket.destroy()
    },
  }
}

/**
 * Register a one-shot handler for `signal` and return a function that
 * un-registers it. Defaults to the `process` emitter; pass a stub
 * EventEmitter to exercise it without sending a real OS signal.
 *
 * `once` means the handler fires at most one time; the returned unregister is
 * idempotent and safe to call whether or not the signal ever arrived.
 */
export function onceSignal(
  signal: NodeJS.Signals,
  handler: (signal: NodeJS.Signals) => void,
  emitter: NodeJS.EventEmitter = process,
): () => void {
  emitter.once(signal, handler)
  return () => {
    emitter.removeListener(signal, handler)
  }
}
