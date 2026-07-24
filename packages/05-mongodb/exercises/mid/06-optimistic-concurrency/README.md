# 06 — Optimistic Concurrency

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: guarded updateOne, version fields, filter-as-guard, read-mutate-write retry loops, lost updates

**Feeds**: `senior/04-transactions` — transactions add multi-document atomicity for when a
filter-guard can't span documents; everything else there builds on the guards you write here.

## Statement

Two admin tabs load the same product, both edit it, both hit Save. Whoever saves second
silently erases the first save — the classic **lost update**. No transaction is needed to
fix this: MongoDB already guarantees that a single `updateOne` — filter check *and*
modification — is **atomic on one document**. If you put your assumption in the filter
(`version: 3`, `stock: { $gte: qty }`), the server either applies your write against the
exact state you assumed, or matches nothing and tells you. That one idea — the
**filter as guard** — covers most of what people reach for transactions to solve.

The stored document (`_id` is the SKU, assigned by the caller):

```ts
{ _id: string, name: string, price: number, stock: number, version: number }
```

You'll build the three layers of the pattern: a single guarded write (`updateIfVersion`),
a retry loop on top of it (`withRetry`), and the version-free special case where the
business rule itself is the guard (`reserveStock`).

## Requirements

1. `updateIfVersion(col, id, patch, expectedVersion)` — a **single** `updateOne` whose
   filter is `{ _id: id, version: expectedVersion }` and whose update is the patch via
   `$set` plus `$inc: { version: 1 }`. Returns `{ ok: true, newVersion }` on a match
   (derive `newVersion` — no read-back needed). On a miss, classify with a second read:
   document exists → `{ ok: false, reason: 'version-conflict' }`, otherwise
   `{ ok: false, reason: 'not-found' }`.
2. `withRetry(col, id, mutate, { maxAttempts } = {})` — read the document, call
   `mutate(doc)` to get a patch, write it with `updateIfVersion` guarded by the version
   you read. On `version-conflict`, loop: **re-read and re-mutate against the fresh
   document**. After `maxAttempts` total attempts (default 3) throw `ConflictError`
   (carrying `id` and `attempts`). Resolves to `{ doc, attempts }` where `doc` is the
   post-write document.
3. `mutate` is a **pure** function `doc → patch` (sync or async). It may run once per
   attempt, so it must not carry side effects or accumulate state.
4. A missing document → throw `NotFoundError` (from the loop's read, or when
   `updateIfVersion` reports `not-found` mid-loop).
5. `reserveStock(col, sku, qty)` — one `updateOne` with the predicate **in the filter**:
   `{ _id: sku, stock: { $gte: qty } }`, update `$inc: { stock: -qty }`. Returns `true`
   if the reservation landed, `false` otherwise. No version field, no retry — the
   business rule is the guard.
6. Validate before any I/O: `withRetry` rejects a non-integer or `< 1` `maxAttempts`
   with `RangeError`; `reserveStock` rejects a non-integer or `<= 0` `qty` with
   `RangeError`.

## Edge cases you must handle

- A stale `expectedVersion` → `{ ok: false, reason: 'version-conflict' }`, nothing written
- A missing id → `{ ok: false, reason: 'not-found' }` — **distinct** from a conflict
  (pinned: the classification read runs *after* the failed write; a document deleted in
  that window reports `not-found`, which is acceptable — the write didn't happen either way)
- A patch carrying `_id` or `version` → `TypeError` before any write (those fields are
  repo-owned); a key whose value is `undefined` means "don't touch", never "$set: null"
- An empty patch is a legal guarded write: no `$set` (an empty `$set` is a server
  error), but the version is still checked and incremented
- `withRetry` under persistent contention → `ConflictError` with `attempts === maxAttempts`,
  and no partial write from any failed attempt
- `reserveStock` can drain stock to exactly `0`; it returns `false` for both insufficient
  stock and an unknown sku (pinned: the contract does not distinguish them)
- **Concurrency**: N racing `withRetry` increments all land (final value exact, final
  `version` === number of successful writes); racing `reserveStock` calls never oversell
  (final stock === initial − successes × qty, never negative)

## Constraints

- Strict TypeScript; `mongodb` v6 driver. Plain `MongoMemoryServer` — **no sessions, no
  transactions, no replica set**. The whole point is that you don't need them here.
- Each guarded write is exactly **one** `updateOne` — never `findOne` then an unguarded
  `updateOne` (that read-then-write gap is the bug this exercise exists to kill).
- `ConflictError` and `NotFoundError` are exported classes with `name` set and the
  documented fields — callers must be able to `instanceof` them.
- `src/` receives a connected `Collection<ProductDoc>` — no connection management.

## Example

```ts
// Tab A and Tab B both loaded { version: 0, price: 100 }.
await updateIfVersion(col, 'widget', { price: 120 }, 0) // → { ok: true, newVersion: 1 }
await updateIfVersion(col, 'widget', { price: 90 }, 0)  // → { ok: false, reason: 'version-conflict' }
                                                        // Tab B must re-read — no silent overwrite.

// Retry loop: increment survives any interleaving.
await withRetry(col, 'widget', (doc) => ({ price: doc.price + 1 })) // → { doc, attempts }

// The classic: the business rule IS the guard.
await reserveStock(col, 'widget', 4) // → true  (stock had ≥ 4; decremented atomically)
await reserveStock(col, 'widget', 99) // → false (insufficient — nothing written)
```

## Run

- `pnpm vitest run packages/05-mongodb/exercises/mid/06-optimistic-concurrency` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/mid/06-optimistic-concurrency` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give it
  a couple of minutes; subsequent runs reuse the cache.
