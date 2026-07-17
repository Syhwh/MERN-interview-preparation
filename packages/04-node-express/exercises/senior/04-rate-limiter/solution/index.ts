import type { Request, RequestHandler } from 'express'

/** Outcome of recording one hit against a key. */
export interface HitResult {
  /** Hits in the trailing window `[now - windowMs, now]`, including this one. */
  count: number
  /** Timestamp (ms) of the oldest hit still inside the window. */
  oldestInWindowMs: number
}

/**
 * Pluggable backing store. Promise-based even for the in-memory impl so a
 * Redis store (ZADD / ZREMRANGEBYSCORE / ZCARD) drops in unchanged.
 */
export interface RateLimitStore {
  hit(key: string, now: number, windowMs: number): Promise<HitResult>
  readonly size: number
}

export interface RateLimitOptions {
  windowMs: number
  max: number
  keyFn?: (req: Request) => string
  store?: RateLimitStore
}

/**
 * In-memory sliding-window-log store: per key, the sorted timestamps of recent
 * hits (the "log"). Not safe across processes — see README.
 */
export function createMemoryStore(): RateLimitStore {
  // Timestamps arrive monotonically (Date.now() from the middleware), so each
  // key's array stays sorted ascending by construction — oldest at index 0.
  const logs = new Map<string, number[]>()

  /** Drop timestamps `<= cutoff`; survivors are a sorted suffix. */
  function liveSuffix(entries: number[], cutoff: number): number[] {
    let firstLive = 0
    while (firstLive < entries.length && (entries[firstLive] as number) <= cutoff) {
      firstLive += 1
    }
    return firstLive === 0 ? entries : entries.slice(firstLive)
  }

  return {
    async hit(key, now, windowMs) {
      const cutoff = now - windowMs

      // Opportunistic sweep: any OTHER key whose whole log has aged out is
      // deleted here, so `size` tracks active traffic rather than every key
      // ever seen — no background timer to leak. Cost is O(keys) per hit; a
      // production store pushes this onto Redis TTL / a sharded reaper.
      for (const [otherKey, entries] of logs) {
        if (otherKey === key) continue
        if (liveSuffix(entries, cutoff).length === 0) logs.delete(otherKey)
      }

      const live = liveSuffix(logs.get(key) ?? [], cutoff)
      live.push(now)
      logs.set(key, live)

      return { count: live.length, oldestInWindowMs: live[0] as number }
    },

    get size() {
      return logs.size
    },
  }
}

/**
 * Sliding-window-log rate limiter. See README.md for the header and status
 * contract.
 */
export function rateLimit(options: RateLimitOptions): RequestHandler {
  const { windowMs, max } = options
  const keyFn = options.keyFn ?? ((req) => req.ip ?? 'unknown')
  const store = options.store ?? createMemoryStore()

  return (req, res, next) => {
    const key = keyFn(req)
    const now = Date.now()

    // Express 5 forwards this rejection to the error handler if the store fails.
    store
      .hit(key, now, windowMs)
      .then(({ count, oldestInWindowMs }) => {
        // Seconds until the oldest in-window hit ages out and frees a slot.
        const resetSeconds = Math.max(0, Math.ceil((oldestInWindowMs + windowMs - now) / 1000))
        const remaining = Math.max(0, max - count)

        res.setHeader('RateLimit-Limit', String(max))
        res.setHeader('RateLimit-Remaining', String(remaining))
        res.setHeader('RateLimit-Reset', String(resetSeconds))

        if (count > max) {
          res.setHeader('Retry-After', String(resetSeconds))
          res
            .status(429)
            .json({ error: { message: 'Too Many Requests', status: 429 } })
          return
        }
        next()
      })
      .catch(next)
  }
}
