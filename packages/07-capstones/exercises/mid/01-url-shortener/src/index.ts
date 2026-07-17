/**
 * A small URL-shortener service.
 *
 * `createApp(store)` returns an Express 5 app; the persistence + code-generation
 * boundary is injected as a `LinkStore` so the routes stay storage-agnostic and
 * each test boot gets a fresh, isolated store. `createInMemoryStore()` is the
 * reference in-memory implementation.
 *
 * See README.md for the full contract.
 *
 * STUB NOTE: both factories throw `Not implemented` — that is the intended
 * failing state of the stub, and it is why every test starts red.
 */
import type { Express } from 'express'

/** A stored short link. `createdAt` is an ISO-8601 timestamp. */
export interface ShortLink {
  code: string
  url: string
  clicks: number
  createdAt: string
}

/**
 * Persistence + code-generation boundary.
 *
 * The store owns short-code generation because it owns the state that makes a
 * code collision-free (a counter or a set of taken codes). Routes never invent
 * codes themselves.
 */
export interface LinkStore {
  /** Persist `url` under a freshly generated, collision-free code. */
  save(url: string): ShortLink
  /** Read a link without mutating it (used by the stats route). */
  get(code: string): ShortLink | undefined
  /** Increment the click counter and return the updated link, or undefined if unknown. */
  recordClick(code: string): ShortLink | undefined
}

/** In-memory LinkStore backed by a Map, with counter-based short codes. */
export function createInMemoryStore(): LinkStore {
  throw new Error('Not implemented')
}

/**
 * Build the app. Routes:
 * - POST /shorten            → 201 { code, shortUrl } | 400 { error, issues }
 * - GET  /:code              → 302 redirect (Location) + click++ | 404 { error }
 * - GET  /api/:code/stats    → 200 { code, url, clicks, createdAt } | 404 { error }
 *
 * A malformed JSON request body is a 400, never a crash.
 */
export function createApp(store: LinkStore): Express {
  throw new Error('Not implemented')
}
