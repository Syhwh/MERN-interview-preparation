/**
 * The in-process link service the pipeline drives (a URL-shortener-style HTTP
 * service). YOU design the data model and the idempotency strategy — the spec
 * in README.md states INVARIANTS, not an API. What must be observably true:
 *
 * - `createService(config?)` returns `{ app, store }`. `app` is an Express app
 *   exposing at least `POST /links` (create) and `GET /links/:code`. Success
 *   bodies conform to `LinkSchema`; every error body conforms to `ApiErrorSchema`.
 * - `store` exposes `count()` (how many distinct records exist) and `all()` —
 *   the collision-freedom probe reads `store.count()`.
 * - Create is **idempotent**: driving the same logical resource through create
 *   many times (concurrently, and after a retry) must leave exactly ONE record.
 *   How you key that (natural key? client token?) is your decision — record it
 *   in DECISION.md before you build.
 * - `config.processingDelayMs` (optional) adds latency AFTER the write commits,
 *   so tests can make requests overlap. It must not affect idempotency.
 */
import type { Express } from 'express'
import type { Link } from './contract.js'

/** Persistence boundary. `save` is the whole idempotency contract. */
export interface LinkStore {
  save(url: string): Link
  get(code: string): Link | undefined
  /** How many distinct records exist — the collision-freedom observable. */
  count(): number
  all(): Link[]
}

export interface ServiceConfig {
  /** Artificial per-request latency (ms), applied after the write commits. */
  processingDelayMs?: number
}

export interface Service {
  app: Express
  store: LinkStore
}

/** In-memory store with an idempotent, collision-free `save`. */
export function createLinkStore(): LinkStore {
  throw new Error('Not implemented')
}

/** Build the service. Returns the Express app and a handle on its store. */
export function createService(_config: ServiceConfig = {}): Service {
  throw new Error('Not implemented')
}
