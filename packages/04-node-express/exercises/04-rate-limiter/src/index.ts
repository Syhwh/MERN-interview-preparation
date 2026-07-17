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
  /**
   * Record `now` for `key`, drop timestamps `<= now - windowMs`, and report
   * the surviving count plus the oldest surviving timestamp.
   */
  hit(key: string, now: number, windowMs: number): Promise<HitResult>
  /** Number of keys currently tracked — lets tests assert pruning. */
  readonly size: number
}

export interface RateLimitOptions {
  windowMs: number
  max: number
  /** Defaults to `req.ip`. */
  keyFn?: (req: Request) => string
  /** Defaults to a fresh in-memory store. */
  store?: RateLimitStore
}

/** In-memory sliding-window-log store. Not safe across processes — see README. */
export function createMemoryStore(): RateLimitStore {
  throw new Error('Not implemented')
}

/**
 * Sliding-window-log rate limiter. See README.md for the header and status
 * contract.
 */
export function rateLimit(options: RateLimitOptions): RequestHandler {
  throw new Error('Not implemented')
}
