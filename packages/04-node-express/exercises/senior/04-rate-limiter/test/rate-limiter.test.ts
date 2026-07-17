import express from 'express'
import type { Express, Request } from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryStore, rateLimit } from '../src/index.js'
import type { RateLimitOptions } from '../src/index.js'

/**
 * Fake ONLY Date, so `Date.now()` is deterministic while supertest's real
 * socket IO (setImmediate/timers) keeps running — the pattern that avoids
 * hangs when mixing fake timers with network IO.
 */
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(0)
})
afterEach(() => {
  vi.useRealTimers()
})

function makeApp(options: RateLimitOptions): Express {
  const app = express()
  app.use(rateLimit(options))
  app.get('/', (_req, res) => {
    res.json({ ok: true })
  })
  return app
}

/** One request; optionally with an X-User header for custom-key tests. */
function hit(app: Express, user?: string): request.Test {
  const req = request(app).get('/')
  return user === undefined ? req : req.set('X-User', user)
}

describe('normal cases', () => {
  it('allows requests up to max and blocks the one past it', async () => {
    const app = makeApp({ windowMs: 1000, max: 3 })
    for (let i = 0; i < 3; i += 1) {
      const res = await hit(app)
      expect(res.status).toBe(200)
    }
    const blocked = await hit(app)
    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual({ error: { message: expect.any(String), status: 429 } })
  })

  it('sets RateLimit-Limit and a counting-down Remaining', async () => {
    const app = makeApp({ windowMs: 60_000, max: 5 })
    const first = await hit(app)
    expect(first.headers['ratelimit-limit']).toBe('5')
    expect(first.headers['ratelimit-remaining']).toBe('4')
    const second = await hit(app)
    expect(second.headers['ratelimit-remaining']).toBe('3')
  })

  it('sets RateLimit-Reset to seconds until the oldest hit ages out', async () => {
    const app = makeApp({ windowMs: 10_000, max: 5 })
    const res = await hit(app) // oldest = 0, window 10s → reset 10
    expect(res.headers['ratelimit-reset']).toBe('10')
  })

  it('the store reports the number of tracked keys', async () => {
    const store = createMemoryStore()
    expect(store.size).toBe(0)
    await store.hit('a', 0, 1000)
    await store.hit('b', 0, 1000)
    expect(store.size).toBe(2)
  })
})

describe('edge cases', () => {
  it('proves sliding: when only the oldest hit expires, exactly one more is allowed', async () => {
    const app = makeApp({ windowMs: 1000, max: 3 })

    vi.setSystemTime(0)
    expect((await hit(app)).status).toBe(200) // log: [0]
    vi.setSystemTime(100)
    expect((await hit(app)).status).toBe(200) // log: [0,100]
    vi.setSystemTime(200)
    expect((await hit(app)).status).toBe(200) // log: [0,100,200] — at max

    // Still inside the window: the 4th, before anything expires, is blocked.
    vi.setSystemTime(250)
    expect((await hit(app)).status).toBe(429)

    // Advance so ONLY the oldest (t=0) ages out: cutoff = 1000 - 1000 = 0,
    // t=0 <= 0 is out; t=100, t=200 survive (the 250 hit was blocked and NOT
    // recorded... it WAS recorded — see below). A fixed window would have
    // reset entirely here; the sliding log frees exactly one slot.
    vi.setSystemTime(1000)
    // Recorded hits still in window at cutoff 0: 100, 200, 250 → 3 (at max),
    // so this proves the log is exact even counting the earlier over-limit hit.
    expect((await hit(app)).status).toBe(429)

    // A fresh limiter isolates the pure "one oldest expires → one allowed" proof.
    const clean = makeApp({ windowMs: 1000, max: 3 })
    vi.setSystemTime(0)
    await hit(clean)
    vi.setSystemTime(100)
    await hit(clean)
    vi.setSystemTime(200)
    await hit(clean) // at max, log [0,100,200]

    vi.setSystemTime(1000) // cutoff 0 → t=0 out, [100,200] live: one slot freed
    expect((await hit(clean)).status).toBe(200) // allowed, log [100,200,1000]

    vi.setSystemTime(1001) // cutoff 1 → [100,200,1000] survive, at max again
    expect((await hit(clean)).status).toBe(429)
  })

  it('Retry-After equals ceil-seconds until the oldest hit leaves the window', async () => {
    const app = makeApp({ windowMs: 1000, max: 2 })
    vi.setSystemTime(0)
    await hit(app) // oldest = 0
    vi.setSystemTime(300)
    await hit(app) // at max
    vi.setSystemTime(400)
    const blocked = await hit(app) // 429: (0 + 1000 - 400)/1000 = 0.6 → ceil 1
    expect(blocked.status).toBe(429)
    expect(blocked.headers['retry-after']).toBe('1')
    expect(blocked.headers['ratelimit-reset']).toBe('1')
  })

  it('RateLimit-Remaining clamps at 0 and never goes negative when over limit', async () => {
    const app = makeApp({ windowMs: 1000, max: 1 })
    await hit(app)
    const over = await hit(app)
    expect(over.status).toBe(429)
    expect(over.headers['ratelimit-remaining']).toBe('0')
  })

  it('keeps two keys independent (custom keyFn on a header)', async () => {
    const keyFn = (req: Request): string => req.header('x-user') ?? 'anon'
    const app = makeApp({ windowMs: 1000, max: 2, keyFn })

    expect((await hit(app, 'alice')).status).toBe(200)
    expect((await hit(app, 'alice')).status).toBe(200)
    expect((await hit(app, 'alice')).status).toBe(429) // alice exhausted

    // bob is untouched by alice's usage.
    expect((await hit(app, 'bob')).status).toBe(200)
    expect((await hit(app, 'bob')).status).toBe(200)
    expect((await hit(app, 'bob')).status).toBe(429)
  })

  it('prunes keys after a full window of inactivity (store.size drops)', async () => {
    const store = createMemoryStore()
    vi.setSystemTime(0)
    await store.hit('stale', 0, 1000)
    await store.hit('active', 0, 1000)
    expect(store.size).toBe(2)

    // A later hit on 'active' sweeps 'stale', whose only timestamp has aged out.
    vi.setSystemTime(2000)
    await store.hit('active', 2000, 1000)
    expect(store.size).toBe(1)
  })

  it('a store failure is forwarded to Express error handling, not swallowed', async () => {
    const app = express()
    const brokenStore = {
      size: 0,
      hit: async (): Promise<never> => {
        throw new Error('redis down')
      },
    }
    app.use(rateLimit({ windowMs: 1000, max: 5, store: brokenStore }))
    app.get('/', (_req, res) => {
      res.json({ ok: true })
    })
    // Default Express error handler → 500; the point is it doesn't hang or crash.
    const res = await request(app).get('/')
    expect(res.status).toBe(500)
  })
})
