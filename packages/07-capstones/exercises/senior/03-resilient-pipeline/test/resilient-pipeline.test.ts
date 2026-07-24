/**
 * Invariant tests for the resilient pipeline.
 *
 * These grade *outcomes and observable properties*, not one blessed design.
 * They never inspect the queue's internals or a self-reported `active`;
 * concurrency is measured by INSTRUMENTING the wire (a shared in-flight counter
 * the test reads), idempotency by counting the records the service actually
 * stored, and resilience by driving injected faults through the real sockets.
 */
import { afterEach, describe, expect, it } from 'vitest'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import {
  CONTRACT_VIOLATION_STATUS,
  NETWORK_ERROR_STATUS,
  createService,
  runWorkload,
} from '../src/index.js'
import type { LinkStore, ServiceConfig } from '../src/index.js'

const openServers: Server[] = []

interface Harness {
  baseUrl: string
  store: LinkStore
}

/** Boot the service on an ephemeral port; torn down after each test. */
async function start(config?: ServiceConfig): Promise<Harness> {
  const { app, store } = createService(config)
  const server = app.listen(0)
  openServers.push(server)
  await new Promise<void>((resolve) => server.once('listening', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('expected a TCP address')
  const { port } = address as AddressInfo
  return { baseUrl: `http://127.0.0.1:${port}`, store }
}

afterEach(async () => {
  await Promise.all(
    openServers.splice(0).map(
      (server) =>
        new Promise<void>((resolve) => {
          server.closeAllConnections()
          server.close(() => resolve())
        }),
    ),
  )
})

type FetchInput = Parameters<typeof fetch>[0]
type FetchInit = Parameters<typeof fetch>[1]

/** Pull the `url` out of a create request so faults can be keyed per URL. */
function urlOf(init: FetchInit, input: FetchInput): string {
  if (typeof init?.body === 'string') {
    try {
      const parsed: unknown = JSON.parse(init.body)
      if (parsed !== null && typeof parsed === 'object' && 'url' in parsed) {
        return String((parsed as { url: unknown }).url)
      }
    } catch {
      /* fall through */
    }
  }
  return String(input)
}

/**
 * Wrap a fetch to count concurrent in-flight requests. `max` is the high-water
 * mark of real requests on the wire — the honest measure of outbound
 * concurrency, independent of whatever the queue claims about itself.
 */
function instrument(inner: typeof fetch): { fetch: typeof fetch; readonly max: number } {
  let inFlight = 0
  let max = 0
  const fetchImpl: typeof fetch = async (input, init) => {
    inFlight += 1
    max = Math.max(max, inFlight)
    try {
      return await inner(input, init)
    } finally {
      inFlight -= 1
    }
  }
  return {
    fetch: fetchImpl,
    get max() {
      return max
    },
  }
}

interface FaultOptions {
  /** Number of times (per URL) to fail before letting the request through. */
  count: number
  /**
   * When true, the request reaches the server (the write COMMITS) and only the
   * response is lost — the realistic case that makes idempotency necessary.
   * When false, the request never leaves the client (a clean transient).
   */
  afterCommit: boolean
}

/** Inject transient failures, keyed per URL. */
function withFaults(inner: typeof fetch, options: FaultOptions): typeof fetch {
  const seen = new Map<string, number>()
  return async (input, init) => {
    const key = urlOf(init, input)
    const n = (seen.get(key) ?? 0) + 1
    seen.set(key, n)
    const shouldFail = n <= options.count
    if (shouldFail && !options.afterCommit) {
      throw new TypeError('injected transient failure (request never sent)')
    }
    const response = await inner(input, init)
    if (shouldFail && options.afterCommit) {
      throw new TypeError('injected lost response (server already committed)')
    }
    return response
  }
}

/** Corrupt every response body so it violates the contract (drops `code`). */
function withCorruptBodies(inner: typeof fetch): typeof fetch {
  return async (input, init) => {
    const response = await inner(input, init)
    const body: unknown = await response.json().catch(() => ({}))
    const drifted = { ...(body as Record<string, unknown>) }
    delete drifted.code
    return new Response(JSON.stringify(drifted), {
      status: response.status,
      headers: { 'content-type': 'application/json' },
    })
  }
}

describe('resilient pipeline — normal cases', () => {
  it('runs a clean workload: distinct URLs each become exactly one stored link', async () => {
    const { baseUrl, store } = await start()
    const requests = [
      { url: 'https://example.com/a' },
      { url: 'https://example.com/b' },
      { url: 'https://example.com/c' },
    ]

    const { results } = await runWorkload({ baseUrl, requests, concurrency: 2, retries: 0 })

    expect(results).toHaveLength(3)
    expect(results.every((r) => r.ok)).toBe(true)
    expect(store.count()).toBe(3)
  })
})

describe('resilient pipeline — concurrency is bounded on the wire', () => {
  it('never exceeds the declared concurrency, measured by instrumenting fetch', async () => {
    // A per-request server delay forces genuine overlap, so the ceiling is real.
    const { baseUrl, store } = await start({ processingDelayMs: 20 })
    const wire = instrument(fetch)
    const requests = Array.from({ length: 12 }, (_, i) => ({ url: `https://example.com/n/${i}` }))

    const { results } = await runWorkload({
      baseUrl,
      requests,
      concurrency: 3,
      retries: 0,
      backoffMs: () => 1,
      fetchImpl: wire.fetch,
    })

    expect(results.every((r) => r.ok)).toBe(true)
    expect(store.count()).toBe(12)
    // The invariant, whatever the design: at most `concurrency` on the wire...
    expect(wire.max).toBeLessThanOrEqual(3)
    // ...and the test actually created contention, so the bound means something.
    expect(wire.max).toBeGreaterThan(1)
  })

  it('holds the concurrency ceiling even while some jobs are retrying', async () => {
    const { baseUrl, store } = await start({ processingDelayMs: 15 })
    // First attempt of every URL fails pre-commit; retries reissue the request.
    const wire = instrument(withFaults(fetch, { count: 1, afterCommit: false }))
    const requests = Array.from({ length: 10 }, (_, i) => ({ url: `https://example.com/r/${i}` }))

    const { results } = await runWorkload({
      baseUrl,
      requests,
      concurrency: 2,
      retries: 3,
      backoffMs: () => 1,
      fetchImpl: wire.fetch,
    })

    expect(results.every((r) => r.ok)).toBe(true)
    expect(wire.max).toBeLessThanOrEqual(2)
  })
})

describe('resilient pipeline — retries recover from transient failure', () => {
  it('retries until success; no request is permanently lost', async () => {
    const { baseUrl, store } = await start()
    // Each URL fails its first two attempts (pre-commit), succeeds on the third.
    const fetchImpl = withFaults(fetch, { count: 2, afterCommit: false })
    const requests = [{ url: 'https://example.com/x' }, { url: 'https://example.com/y' }]

    const { results } = await runWorkload({
      baseUrl,
      requests,
      concurrency: 2,
      retries: 3,
      backoffMs: () => 1,
      fetchImpl,
    })

    expect(results.every((r) => r.ok)).toBe(true)
    expect(store.count()).toBe(2)
  })

  it('reports a request that exhausts its retries as a typed failure, not a throw', async () => {
    const { baseUrl } = await start()
    // Fails more times than the retry budget allows — the batch must still settle.
    const fetchImpl = withFaults(fetch, { count: 99, afterCommit: false })

    const { results } = await runWorkload({
      baseUrl,
      requests: [{ url: 'https://example.com/doomed' }],
      concurrency: 1,
      retries: 2,
      backoffMs: () => 1,
      fetchImpl,
    })

    expect(results).toHaveLength(1)
    const outcome = results[0]
    expect(outcome?.ok).toBe(false)
    if (outcome && !outcome.ok) expect(outcome.status).toBe(NETWORK_ERROR_STATUS)
  })
})

describe('resilient pipeline — idempotency (collision-freedom under retry)', () => {
  it('N retried creates of the same resource leave exactly one stored record', async () => {
    const { baseUrl, store } = await start()
    // The write commits, then the response is lost, so every retry re-POSTs a
    // URL the server has already stored. Only an idempotent create survives this
    // with a single record — a "mint a new code per POST" design double-writes.
    const fetchImpl = withFaults(fetch, { count: 3, afterCommit: true })
    const SAME = 'https://example.com/same-logical-resource'
    const requests = Array.from({ length: 5 }, () => ({ url: SAME }))

    const { results } = await runWorkload({
      baseUrl,
      requests,
      concurrency: 4,
      retries: 2,
      backoffMs: () => 1,
      fetchImpl,
    })

    expect(results.every((r) => r.ok)).toBe(true)
    // The whole point: one logical resource → one record, however it was keyed.
    expect(store.count()).toBe(1)
    // ...and every caller converged on that one record.
    const codes = new Set(results.map((r) => (r.ok ? r.record.code : 'ERR')))
    expect(codes).toEqual(new Set([store.all()[0]?.code]))
  })

  it('concurrent creates of the same resource do not race into duplicates', async () => {
    // A slow response widens any check-then-insert window; a correct store still
    // yields one record because it commits before it ever yields.
    const { baseUrl, store } = await start({ processingDelayMs: 15 })
    const SAME = 'https://example.com/racy'
    const requests = Array.from({ length: 8 }, () => ({ url: SAME }))

    const { results } = await runWorkload({ baseUrl, requests, concurrency: 8, retries: 0 })

    expect(results.every((r) => r.ok)).toBe(true)
    expect(store.count()).toBe(1)
  })
})

describe('resilient pipeline — contract round-trip', () => {
  it('surfaces a malformed server response as a typed error, never a crash', async () => {
    const { baseUrl } = await start()
    // The server commits fine, but the wire mangles every body off-contract.
    const fetchImpl = withCorruptBodies(fetch)

    const { results } = await runWorkload({
      baseUrl,
      requests: [{ url: 'https://example.com/z' }],
      concurrency: 1,
      retries: 1,
      backoffMs: () => 1,
      fetchImpl,
    })

    // runWorkload resolving at all proves the malformed body did not crash it.
    expect(results).toHaveLength(1)
    const outcome = results[0]
    expect(outcome?.ok).toBe(false)
    if (outcome && !outcome.ok) expect(outcome.status).toBe(CONTRACT_VIOLATION_STATUS)
  })
})
