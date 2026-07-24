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
 * Copies only the keys whose value is present: an explicit `undefined` in a patch must
 * mean "don't touch", never "$set: null". Also the single place repo-owned keys are
 * rejected.
 */
function presentFields(patch: ProductPatch): ProductPatch {
  const fields: ProductPatch = {}
  for (const [key, value] of Object.entries(patch)) {
    if (key === '_id' || key === 'version') {
      throw new TypeError(`Patch must not contain repo-owned field "${key}"`)
    }
    if (value !== undefined) {
      fields[key as keyof ProductPatch] = value as never
    }
  }
  return fields
}

/**
 * Guarded update: applies `patch` only if the stored version still equals
 * `expectedVersion`. The version predicate lives in the FILTER, so the compare and the
 * write are one atomic operation — no interleaving writer can sneak between them.
 */
export async function updateIfVersion(
  col: Collection<ProductDoc>,
  id: string,
  patch: ProductPatch,
  expectedVersion: number,
): Promise<UpdateOutcome> {
  const fields = presentFields(patch)

  // An empty `$set` is a server error; an empty patch is still a legal guarded write
  // (it proves the version and consumes it).
  const update =
    Object.keys(fields).length > 0
      ? { $set: fields, $inc: { version: 1 } }
      : { $inc: { version: 1 } }

  const result = await col.updateOne({ _id: id, version: expectedVersion }, update)

  // matchedCount is the atomic truth: 1 means the guard held and the write applied.
  // The new version is derivable — no read-back round-trip needed.
  if (result.matchedCount === 1) return { ok: true, newVersion: expectedVersion + 1 }

  // matchedCount 0 only says "filter missed" — it cannot tell a stale version from a
  // missing document. A second, advisory read classifies the failure. (A doc deleted
  // between the write and this read reports 'not-found' — pinned in the README.)
  const exists = await col.countDocuments({ _id: id }, { limit: 1 })
  return { ok: false, reason: exists > 0 ? 'version-conflict' : 'not-found' }
}

/**
 * Read → mutate → guarded-write loop. On a version conflict it re-reads the fresh
 * document and tries again, up to `maxAttempts` total attempts, then throws
 * `ConflictError`. `mutate` must be pure: it can run once per attempt.
 */
export async function withRetry(
  col: Collection<ProductDoc>,
  id: string,
  mutate: Mutator,
  opts: { maxAttempts?: number } = {},
): Promise<RetryResult> {
  const maxAttempts = opts.maxAttempts ?? 3
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError(`maxAttempts must be a positive integer, got ${maxAttempts}`)
  }

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const current = await col.findOne({ _id: id })
    if (!current) throw new NotFoundError(id)

    const patch = await mutate(current)
    const outcome = await updateIfVersion(col, id, patch, current.version)

    if (outcome.ok) {
      // The guard proved the stored doc was exactly `current` when the write landed,
      // so the post-image is reconstructable locally — no read-back race window.
      return {
        doc: { ...current, ...presentFields(patch), version: outcome.newVersion },
        attempts: attempt,
      }
    }
    if (outcome.reason === 'not-found') throw new NotFoundError(id)
    // version-conflict → loop: re-read the fresh doc and re-run mutate on it.
  }

  throw new ConflictError(id, maxAttempts)
}

/**
 * Atomically reserve `qty` units: the `stock: { $gte: qty }` predicate in the filter IS
 * the business rule, so overselling is impossible without any version field or retry
 * loop. Returns false for both "not enough stock" and "unknown sku" — the caller's
 * next move (reject the order) is the same either way, so no second read is spent
 * telling them apart.
 */
export async function reserveStock(
  col: Collection<ProductDoc>,
  sku: string,
  qty: number,
): Promise<boolean> {
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new RangeError(`qty must be a positive integer, got ${qty}`)
  }
  const result = await col.updateOne({ _id: sku, stock: { $gte: qty } }, { $inc: { stock: -qty } })
  return result.matchedCount === 1
}
