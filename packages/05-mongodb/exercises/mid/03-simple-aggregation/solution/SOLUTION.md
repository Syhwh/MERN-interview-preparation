# Solution notes — Simple Aggregation

## Approach

Both rollups follow the same skeleton: filter, group, sort, reshape.

1. **`totalsByCategory`**: `$match: { status: 'paid' }` runs first so the group only ever
   sees revenue-bearing orders. `$group` keys on `$category` and computes all three
   accumulators in one pass — `count` (`$sum: 1`), `total` (`$sum: '$amount'`), `avg`
   (`$avg: '$amount'`). `$sort: { total: -1, _id: 1 }` gives a deterministic order (the
   `_id` here is the group key = category, so ties break alphabetically). A final `$project`
   renames `_id` → `category` and drops it.
2. **`monthlyRevenue`**: same `$match`, then `$group` on
   `$dateToString: { format: '%Y-%m', date: '$createdAt', timezone: 'UTC' }`. Bucketing on
   the formatted string is the simplest correct way to collapse a month; `$sort` on that
   string sorts chronologically because `YYYY-MM` is lexicographically ordered.

## Key decisions & tradeoffs

- **`$match` before `$group`, always.** Filtering first shrinks the working set and, on a
  real collection, lets a `status` (or compound) index satisfy the match instead of
  scanning everything. Grouping first and filtering after would be both slower and wrong
  for `avg` (it would average non-paid amounts too).
- **Empty categories need no handling.** `$group` only emits a bucket when at least one
  document falls into it, so a category with only cancelled orders simply never appears —
  no `$match`-after or JS filter required.
- **Explicit `timezone: 'UTC'`.** `$dateToString` defaults to UTC, but stating it makes the
  month boundary independent of any server setting and documents the intent. Bucketing in a
  business timezone would just change the string here.
- **Shape decided in `$project`, not JS.** Renaming and dropping `_id` in the pipeline keeps
  the app layer free of mapping code and means the DB returns exactly the wire shape.

## Complexity

- Both pipelines are O(n) over matched documents for the group, plus an O(k log k) sort of
  the k output buckets (k = distinct categories / months — small).
- With a `status` index (and `{ status, createdAt }` for the monthly one), the `$match`
  becomes an index scan rather than a collection scan.

## What interviewers probe next

- *"Why group on a formatted string instead of `{ year, month }`?"* — Both work; the string
  is a ready-to-return label and sorts correctly as-is. `$group` on a
  `{ $year, $month }` document would need reformatting afterward.
- *"Would `avg` be right if you computed `total / count` in JS?"* — Yes here, but `$avg`
  handles the empty-and-null cases and keeps it one pass; deriving it later duplicates work
  and can drift.
- *"How do you add a grand total row?"* — A `$facet` (one branch for the per-category
  rollup, one for the overall) or a `$group: { _id: null }` in a second facet — the point
  being you don't run two round-trips.
