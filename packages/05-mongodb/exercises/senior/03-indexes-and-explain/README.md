# 03 — Indexes and `explain()`

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: compound indexes, the ESR rule, covered queries, `explain('executionStats')`, query plans

## Statement

An `events` collection of ~2000 documents backs three hot query shapes, and right now
every one of them is a collection scan. Your job is to design the indexes that make all
three **index-served**, and to prove it — the tests don't check timing, they inspect the
query plan with `explain('executionStats')` and assert on the stages and the documents
examined. There is nowhere to hide: either the plan uses an `IXSCAN` and examines the
right number of documents, or the test fails.

Documents:

```ts
{ _id: ObjectId, userId: string, type: string, createdAt: Date, payload: { size: number } }
// 200 distinct userIds, 5 distinct types, createdAt spread over 60 days
```

The organizing idea is the **ESR rule** for compound indexes: order the keys
**Equality, then Sort, then Range**. A query that filters `userId` and `type` by
equality, sorts by `createdAt` descending, and bounds `createdAt` by a range wants the
index `{ userId: 1, type: 1, createdAt: -1 }` — equality fields first (they pin the scan
to a contiguous slice), the sort field next (so the index order *is* the sort order, no
in-memory `SORT`), the range field last (it trims the ends of that already-ordered slice).

## Requirements

1. `ensureEventIndexes(collection)` — create the index(es) so all three queries below are
   index-served. Idempotent.
2. `findUserEventsPage(collection, userId, type, before, limit)` — events for one
   `userId` **and** `type`, with `createdAt < before`, newest first, capped at `limit`.
   Must be served by a compound index with **no in-memory sort**.
3. `countEventsByType(collection, type)` — the number of events of a `type`. Must be a
   **covered** query: answered from the index alone, examining **zero documents**.
4. `latestEventPerUser(collection, userIds)` — for each requested `userId`, that user's
   single newest event (full document). Must exploit the compound index's ordering rather
   than scanning and sorting in memory.

## Edge cases you must handle

- `findUserEventsPage` returns at most `limit` documents, and `totalDocsExamined` stays
  within a tight multiple of `limit` — proof the range + sort ride the index, not a scan
- The page query's winning plan contains **no `SORT` stage** (the index supplies order)
- `countEventsByType` examines **zero** documents (`totalDocsExamined === 0`) — covered
- `latestEventPerUser` returns exactly one event per requested user, and skips userIds
  with no events
- Every query's winning plan uses `IXSCAN`, never `COLLSCAN`

## Constraints

- Strict TypeScript.
- You choose the index set — but every extra index costs writes, so justify each. The
  three requirements are satisfiable with **two** indexes (the compound one, plus one for
  the covered count).
- `countEventsByType` must be covered: the index has to supply everything the query
  reads. A `countDocuments`/`count` over a single-key index qualifies; a `find` that
  returns documents does not.
- No `hint()` gymnastics to force a plan — the natural winning plan must be the indexed
  one.

## Example

```ts
await ensureEventIndexes(events)

const page = await findUserEventsPage(events, 'u017', 'click', new Date('2024-03-01'), 20)
page.length            // ≤ 20, newest first

const plan = await events
  .find({ userId: 'u017', type: 'click', createdAt: { $lt: new Date('2024-03-01') } })
  .sort({ createdAt: -1 }).limit(20)
  .explain('executionStats')
// winning plan: LIMIT → (no SORT) → IXSCAN on { userId, type, createdAt }
// executionStats.totalDocsExamined ≤ 40
```

## What a senior answer looks like

- Recites ESR and can point to each field's role in `{ userId: 1, type: 1, createdAt: -1 }`
  — equality prefix, sort key, range key — and why reordering them reintroduces a `SORT`
  or a broader scan
- Knows a **covered** query needs `totalDocsExamined === 0`: the index holds the answer,
  so the engine never touches the collection — and that adding a projection that names a
  non-indexed field breaks coverage
- Reads a plan tree by walking `winningPlan` + `inputStage` recursively, not by eyeballing
  the top stage — a `SORT` or `FETCH` can hide two levels down
- `latestEventPerUser` uses the compound index's descending `createdAt` so `$group`/`$first`
  (or `$sort` + first-per-user) gets the newest without a blocking in-memory sort
- Treats indexes as a budget: two indexes, each earning its keep, not one per query

## Run

- `pnpm vitest run packages/05-mongodb/exercises/senior/03-indexes-and-explain` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/senior/03-indexes-and-explain` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give
  it a couple of minutes; subsequent runs reuse the cache.
