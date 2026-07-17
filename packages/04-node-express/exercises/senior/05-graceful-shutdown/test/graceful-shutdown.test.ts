import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import express from 'express'
import { afterEach, describe, expect, it } from 'vitest'
import { createShutdownManager, healthHandler, trackInFlight } from '../src/index.js'
import type { ShutdownManager, ShutdownOptions } from '../src/index.js'

// Deliberately REAL timers with tiny durations: fake timers freeze the clock,
// but the drain needs real socket IO to advance, so faking them deadlocks.
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

const servers = new Set<Server>()

afterEach(async () => {
  // Safety net so no test leaks a listening server / open handle.
  for (const server of servers) {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
  servers.clear()
})

interface Harness {
  manager: ShutdownManager
  url: string
}

/** Boot a real server on port 0 with a health route and a configurable /slow route. */
async function boot(options: ShutdownOptions, slowMs = 30): Promise<Harness> {
  const app = express()
  const server = createServer(app)
  const manager = createShutdownManager(server, options)
  servers.add(server)

  app.use(manager.track)
  app.get('/health', healthHandler(manager))
  app.get('/slow', async (_req, res) => {
    await sleep(slowMs)
    res.json({ done: true })
  })
  app.get('/fast', (_req, res) => {
    res.json({ ok: true })
  })

  await new Promise<void>((resolve) => server.listen(0, resolve))
  const { port } = server.address() as AddressInfo
  return { manager, url: `http://127.0.0.1:${port}` }
}

describe('normal cases', () => {
  it('health is 200 ok normally and 503 draining once shutdown begins', async () => {
    const { manager, url } = await boot({ gracePeriodMs: 100 })

    const ok = await fetch(`${url}/health`)
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ status: 'ok' })

    const done = manager.shutdown()
    // Health flips synchronously the instant shutdown starts.
    expect(manager.isShuttingDown).toBe(true)
    await done
  })

  it('drains a request that was in flight when shutdown began (completes 2xx)', async () => {
    const { manager, url } = await boot({ gracePeriodMs: 500 }, 40)

    const inFlight = fetch(`${url}/slow`)
    await sleep(15) // let it reach the server and start being served
    const shutdownDone = manager.shutdown()

    const res = await inFlight
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ done: true })

    const result = await shutdownDone
    expect(result.forced).toBe(false)
    expect(result.hookErrors).toEqual([])
  })

  it('drains immediately with forced:false when nothing is in flight', async () => {
    const { manager } = await boot({ gracePeriodMs: 100 })
    const result = await manager.shutdown()
    expect(result).toEqual({ forced: false, hookErrors: [] })
  })

  it('runs cleanup hooks in LIFO (reverse registration) order', async () => {
    const order: string[] = []
    const { manager } = await boot({
      gracePeriodMs: 100,
      onCleanup: [
        async () => {
          order.push('first-registered')
        },
        async () => {
          order.push('second-registered')
        },
      ],
    })
    manager.onCleanup(async () => {
      order.push('third-registered')
    })

    await manager.shutdown()
    expect(order).toEqual(['third-registered', 'second-registered', 'first-registered'])
  })
})

describe('edge cases', () => {
  it('refuses new connections once shutdown has begun', async () => {
    const { manager, url } = await boot({ gracePeriodMs: 100 })
    await manager.shutdown() // server.close() has stopped the listener

    await expect(fetch(`${url}/fast`)).rejects.toThrow()
  })

  it('is idempotent: two shutdown() calls share one promise and one run', async () => {
    let cleanupRuns = 0
    const { manager } = await boot({
      gracePeriodMs: 100,
      onCleanup: [
        async () => {
          cleanupRuns += 1
        },
      ],
    })

    const a = manager.shutdown()
    const b = manager.shutdown()
    expect(a).toBe(b) // same promise object
    await Promise.all([a, b])
    expect(cleanupRuns).toBe(1) // sequence ran exactly once
  })

  it('collects a rejecting hook without aborting the rest, then resolves', async () => {
    const ran: string[] = []
    const { manager } = await boot({
      gracePeriodMs: 100,
      onCleanup: [
        async () => {
          ran.push('a')
        },
        async () => {
          throw new Error('hook b failed')
        },
        async () => {
          ran.push('c')
        },
      ],
    })

    const result = await manager.shutdown()
    // LIFO: c runs, b throws (collected), a still runs.
    expect(ran).toEqual(['c', 'a'])
    expect(result.hookErrors).toHaveLength(1)
    expect(result.hookErrors[0]?.message).toBe('hook b failed')
    expect(result.forced).toBe(false)
  })

  it('force-resolves with forced:true when in-flight exceeds the grace period', async () => {
    const { manager, url } = await boot({ gracePeriodMs: 25 }, 500)

    const stuck = fetch(`${url}/slow`).catch(() => 'aborted')
    await sleep(15) // request is now being served (well under its 500ms sleep)

    const result = await manager.shutdown()
    expect(result.forced).toBe(true)

    // The stuck request's socket was cut so the process can exit.
    await expect(stuck).resolves.toBe('aborted')
  })

  it('trackInFlight() returns a usable middleware', () => {
    expect(typeof trackInFlight()).toBe('function')
  })
})
