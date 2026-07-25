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

The organizing idea is the **ESR rule** for compound indexes: order a compound index's
keys **Equality, then Sort, then Range**. Classifying the fields the page query touches —
which are equality-matched, which supplies the sort order, which is a range bound — and
committing to a key order from that classification is the design work of this exercise.
That is what you record below **before** you implement.

## Decision (record before you implement)

Do not reach for a remembered index shape — **design it**. In `DECISION.md`, for the page
query (`findUserEventsPage`: equality on `userId` and `type`, sort `createdAt` descending,
range bound on `createdAt`), write out each field's role (Equality / Sort / Range), then
state the compound index key order you chose and justify it **field by field** against the
ESR rule — why each field sits where it does, and what goes wrong if two of them swap
(e.g. the range field ahead of the sort field forcing a blocking in-memory `SORT`). Do the
same for the second index that makes `countEventsByType` a covered `COUNT_SCAN`, and
justify why the set is two indexes and not one or three (every extra index costs writes).
The `explain()` plan assertions below grade whether your design actually works — `IXSCAN`,
no `SORT` stage, `totalDocsExamined` within a tight multiple of `limit`, zero docs examined
for the covered count — so a wrong key order fails the tests, and `DECISION.md` is where the
reasoning behind the right one lives.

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
// winning plan: LIMIT → (no SORT) → IXSCAN on your compound index
// executionStats.totalDocsExamined ≤ 40
```

## Run

- `pnpm vitest run packages/05-mongodb/exercises/senior/03-indexes-and-explain` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/senior/03-indexes-and-explain` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give
  it a couple of minutes; subsequent runs reuse the cache.
