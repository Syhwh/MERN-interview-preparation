import type { Express } from 'express'

/** An item in the collection served by `GET /items`. */
export interface Item {
  id: string
  name: string
  qty: number
}

/** The response envelope for a listing request. */
export interface ListResponse {
  items: Item[]
  page: number
  limit: number
  total: number
  totalPages: number
}

/**
 * An app exposing `GET /items` with pagination, sorting, and search over the
 * injected collection. See README.md for the query contract. Never calls
 * `app.listen`, and never mutates the `items` array it was given.
 */
export function createApp(items: readonly Item[]): Express {
  throw new Error('Not implemented')
}
