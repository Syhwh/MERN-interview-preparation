# 05 — Index Basics

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: createIndex, unique constraints, E11000, explain('executionStats'), IXSCAN vs COLLSCAN

## Statement

A `users` collection is getting duplicate-email rows and slow email lookups. You'll fix
both: add a **unique index on `email`** (which enforces uniqueness *and* backs fast
lookups), then prove the lookup actually uses it by reading the query plan out of
`explain()`.

Stored document (MongoDB assigns `_id`):

```ts
{ _id: ObjectId, email: string, name: string }
```

## Requirements

1. `ensureEmailIndex(coll)` — creates a **unique** index on `email`. Idempotent (calling it
   again is a no-op). Returns the index name.
2. `findByEmail(coll, email)` — exact-match lookup; returns the stored user or `null`.
3. `explainEmailQuery(coll, email)` — runs the email lookup with
   `explain('executionStats')` and returns the raw explain document.
4. `planUsesIndex(explain)` — walks an explain result and returns `true` if the winning plan
   used an index (`IXSCAN`), `false` for a full collection scan (`COLLSCAN`).

## Edge cases you must handle

- Inserting a second user with an existing email is rejected with **error code 11000**, and
  the duplicate is not stored
- `findByEmail` with no match → `null`
- `planUsesIndex` returns `true` for the indexed email lookup and `false` for a query on a
  non-indexed field (`name`) — the collection-scan control
- `ensureEmailIndex` called twice does not create a second index

## Constraints

- Strict TypeScript; no `any`.
- The uniqueness guarantee comes from the **index**, not an application-side pre-check.
- `planUsesIndex` must not assume a single fixed `winningPlan` shape — the stage nesting
  varies across server versions, so walk the tree.

## Example

```ts
await ensureEmailIndex(coll)                 // unique index on email
await findByEmail(coll, 'bob@example.com')   // → { _id, email, name } | null

// Duplicate insert now fails:
// MongoServerError: E11000 duplicate key error  (err.code === 11000)

const explain = await explainEmailQuery(coll, 'bob@example.com')
planUsesIndex(explain)   // → true  (IXSCAN)

const scan = await coll.find({ name: 'Bob' }).explain('executionStats')
planUsesIndex(scan)      // → false (COLLSCAN — name is not indexed)
```

## What a strong answer looks like

- Uniqueness enforced by a `{ unique: true }` index, not a racy `findOne`-then-`insert`
  pre-check — the index is the only authority under concurrency
- `createIndex` relied on for idempotency (same spec + name is a no-op) rather than
  guarding with a "does it exist?" query
- Duplicate detection by **error code 11000**, not by string-matching the message
- `explain('executionStats')` (not the default `queryPlanner` verbosity) so the plan
  reflects what actually ran
- `planUsesIndex` deep-searches the plan for the `IXSCAN` stage instead of hard-coding
  `winningPlan.inputStage.stage` — resilient to the FETCH→IXSCAN nesting and version drift

## Run

- `pnpm vitest run packages/05-mongodb/exercises/mid/05-indexes-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/mid/05-indexes-basics` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give it
  a couple of minutes; subsequent runs reuse the cache.
