import type { Collection } from 'mongodb'

/** Stored shape. `_id` is the SKU; `version` is the optimistic-concurrency counter. */
export interface ProductDoc {
  _id: string
  name: string
  price: number
  stock: number
  version: number
}

/** Fields a caller may patch. `_id` and `version` are repo-owned — never patchable. */
export type ProductPatch = Partial<Omit<ProductDoc, '_id' | 'version'>>

/** Outcome of a guarded write. `not-found` and `version-conflict` are distinct. */
export type UpdateOutcome =
  | { ok: true; newVersion: number }
  | { ok: false; reason: 'version-conflict' | 'not-found' }

/** Computes a patch from the current document. Must be pure — it may run several times. */
export type Mutator = (doc: Readonly<ProductDoc>) => ProductPatch | Promise<ProductPatch>

/** What `withRetry` resolves to: the post-write document and how many attempts it took. */
export interface RetryResult {
  doc: ProductDoc
  attempts: number
}

/** Every attempt lost the race: the document changed under us `attempts` times. */
export class ConflictError extends Error {
  readonly id: string
  readonly attempts: number
  constructor(id: string, attempts: number) {
    super(`Document "${id}" still conflicted after ${attempts} attempt(s)`)
    this.name = 'ConflictError'
    this.id = id
    this.attempts = attempts
  }
}

/** The document does not exist (at read time, or was deleted mid-loop). */
export class NotFoundError extends Error {
  readonly id: string
  constructor(id: string) {
    super(`Document "${id}" does not exist`)
    this.name = 'NotFoundError'
    this.id = id
  }
}

/**
 * Guarded update: applies `patch` (plus `$inc: { version: 1 }`) in a SINGLE `updateOne`
 * whose filter includes `version: expectedVersion`. Distinguishes a stale version from
 * a missing document. A patch carrying `_id` or `version` throws a `TypeError` before
 * any write; keys with an `undefined` value are ignored, and an empty patch is still a
 * legal guarded write that consumes the version.
 */
export function updateIfVersion(
  col: Collection<ProductDoc>,
  id: string,
  patch: ProductPatch,
  expectedVersion: number,
): Promise<UpdateOutcome> {
  throw new Error('Not implemented')
}

/**
 * Read → mutate → guarded-write loop: on a `version-conflict` it re-reads the fresh
 * document, re-runs `mutate` on it, and tries again — up to `maxAttempts` total
 * attempts (default 3), then throws `ConflictError`. A missing document throws
 * `NotFoundError`; an invalid `maxAttempts` throws `RangeError` before any I/O.
 */
export function withRetry(
  col: Collection<ProductDoc>,
  id: string,
  mutate: Mutator,
  opts?: { maxAttempts?: number },
): Promise<RetryResult> {
  throw new Error('Not implemented')
}

/**
 * Atomically reserve `qty` units by putting the business rule in the filter:
 * `stock: { $gte: qty }` + `$inc: { stock: -qty }` in one `updateOne`. Returns `true`
 * when the reservation landed, `false` for insufficient stock OR an unknown sku (the
 * contract deliberately does not distinguish them). A non-positive or non-integer
 * `qty` throws a `RangeError` before any I/O. No version field involved.
 */
export function reserveStock(
  col: Collection<ProductDoc>,
  sku: string,
  qty: number,
): Promise<boolean> {
  throw new Error('Not implemented')
}
