import type { Collection, Document, WithId } from 'mongodb'

/** Stored user document (MongoDB assigns `_id`). */
export interface User {
  email: string
  name: string
}

/**
 * Creates a **unique** index on `email` (idempotent — safe to call repeatedly).
 * Returns the index name.
 */
export function ensureEmailIndex(coll: Collection<User>): Promise<string> {
  throw new Error('Not implemented')
}

/** Exact-match lookup by email. Returns the stored user, or `null`. */
export function findByEmail(coll: Collection<User>, email: string): Promise<WithId<User> | null> {
  throw new Error('Not implemented')
}

/**
 * Runs the email lookup with `explain('executionStats')` and returns the raw explain
 * document, so a test can inspect which query plan the server chose.
 */
export function explainEmailQuery(coll: Collection<User>, email: string): Promise<Document> {
  throw new Error('Not implemented')
}

/**
 * Walks an `explain('executionStats')` result and reports whether the winning plan used an
 * index (`IXSCAN`) rather than a full collection scan (`COLLSCAN`).
 */
export function planUsesIndex(explain: Document): boolean {
  throw new Error('Not implemented')
}
