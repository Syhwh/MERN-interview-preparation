# Solution notes — Indexes and `explain()`

## Approach

Three query shapes, **two** indexes, and a plan the tests can verify:

1. **`{ userId: 1, type: 1, createdAt: -1 }`** — the ESR index. `userId` and `type` are
   equality predicates, so they lead: they pin the scan to a contiguous slice of the
   index. `createdAt` is both the sort key and the range bound, so it comes last —
   descending to match the query's `sort({ createdAt: -1 })`. The index order *is* the
   result order, so the plan is `LIMIT → FETCH → IXSCAN` with **no `SORT`** stage, and
   the `$lt` range just trims one end of the already-ordered slice. `totalDocsExamined`
   tracks `limit`, not collection size.

2. **`{ type: 1 }`** — backs the covered count. `countEventsByType` runs
   `$match: { type } → $count`, which the planner resolves to a **`COUNT_SCAN`**: it
   counts index keys and never touches a document, so `totalDocsExamined === 0`.

`latestEventPerUser` reuses index #1's `userId` prefix: the `$in` match is an `IXSCAN`,
and `$top` picks each group's newest by `createdAt` without a separate blocking sort.

## Key decisions & tradeoffs

- **ESR ordering is not negotiable.** Put `createdAt` before `type` and the equality on
  `type` can no longer bound the scan; put the sort field before the equality fields and
  the index can't deliver sorted-within-group output, so a blocking `SORT` reappears. The
  test asserts the absence of `SORT` precisely to catch a mis-ordered index.
- **Covered count via `$count`, not `countDocuments`.** `$match` + `$count` collapses to
  `COUNT_SCAN`. A covered `find` with `projection: { _id: 0, type: 1 }` also examines
  zero documents but streams every matching key; `COUNT_SCAN` is the tighter, idiomatic
  count. Note the fragility: a projection naming any non-indexed field breaks coverage
  and forces a `FETCH`.
- **Two indexes, deliberately.** The compound index does double duty (page query +
  latest-per-user); only the covered count needs its own. Every index is write
  amplification, so the answer is the *minimum* set that makes all three plans indexed —
  not one index per query.
- **`$top` over `$sort` + `$first`.** `$top` (5.2+) expresses "newest per group"
  directly and keeps the plan free of an extra top-level sort. `$sort` + `$group`/`$first`
  is the pre-5.2 equivalent and would show a `SORT` stage — fine here, since
  latest-per-user has no no-sort requirement, but `$top` reads better.

## Complexity

- `findUserEventsPage`: O(log n + limit) — seek into the index, walk `limit` entries.
- `countEventsByType`: O(log n + k) key walk over the matching `type` range, zero fetches.
- `latestEventPerUser`: O(#matching events) — the `$in` bounds the scan to the requested
  users; grouping is over that bounded set.

## What interviewers probe next

- *"Walk the plan tree — how do you know there's no hidden sort?"* — Recurse
  `winningPlan.inputStage` (and `inputStages` for `$or`/merges); a `SORT` or `FETCH` can
  sit two levels below the top stage. The test's `collectStages` does exactly this.
- *"Why `totalDocsExamined ≤ limit*2` instead of `=== limit`?"* — It's a tight *upper*
  bound that still cleanly separates an index seek (examines ~`limit`) from a scan
  (~2000); the negative-control test makes the contrast explicit. The exact number can
  wobble with `FETCH`/dedup, so a bound is more robust than an equality.
- *"How would you paginate page 2 without `skip`?"* — Range on the compound key: pass the
  last page's `(createdAt)` as the new `before`. `skip` re-walks and discards; a keyset
  cursor keeps every page O(limit).
- *"What breaks coverage on the count?"* — Any FETCH: a projection over a non-indexed
  field, a filter on a field outside the index, or an index that doesn't fully contain
  the predicate. `explain` flips from `COUNT_SCAN`/`PROJECTION_COVERED` to a `FETCH`, and
  `totalDocsExamined` jumps off zero.
