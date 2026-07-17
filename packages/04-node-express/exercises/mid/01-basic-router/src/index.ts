import type { Express } from 'express'

/** A persisted item. `id` is server-generated. */
export interface Item {
  id: string
  name: string
  qty: number
}

/**
 * An in-memory `items` CRUD resource. See README.md for the route contract.
 *
 * Never calls `app.listen` — return the configured app so tests can drive it
 * with supertest.
 */
export function createApp(): Express {
  throw new Error('Not implemented')
}
