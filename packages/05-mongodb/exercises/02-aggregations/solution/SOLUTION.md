# Solution notes — E-commerce Aggregation Pipelines

## Approach

Every pipeline shares one instinct: **filter first, fan out second, compute in the
database**. Order value is never stored, so two reusable expressions carry it:

- `LINE_REVENUE` = `qty * unitPriceCents` — used *after* `$unwind`, per line item.
- `ORDER_TOTAL` = `$sum($map(items → qty*price))` — used on intact documents (inside
  `$facet`), where unwinding would be wrong because each sub-pipeline needs whole orders.

1. **`revenueByMonth`** — `$match: paid` → `$unwind` → **double `$group`**. The first
   `$group` (by order `_id`) rebuilds each order's total; the second (by month string
   from `$dateToString`) sums those and counts orders. Grouping straight to month after
   `$unwind` would make `orderCount` count *line items*. Missing months are naturally
   absent — there's no row to emit.

2. **`topCustomers`** — same double-group to get per-customer totals, then
   `$sort → $limit → $lookup`. The `$limit` sits **before** the join so we look up a
   handful of customers, not all of them. `$sort: { totalSpentCents: -1, _id: 1 }` makes
   ties reproducible.

3. **`categoryStats`** — groups by `(order, category)` first so `$avg` averages
   *per-order* revenue within a category, then by category. `$round(x, 0)` matches
   finance's integer-cents rounding.

4. **`orderFacets`** — a single `$facet` runs three independent sub-pipelines over the
   same input: `byStatus` (group + sort), `priceBuckets` (`$addFields` the total, then
   `$bucket` with `default: 'huge'`), and `recentOrders` (`$sort` desc, `$limit` 5,
   project the computed total). `$facet` always emits exactly one document.

## Key decisions & tradeoffs

- **Double `$group` over `$reduce`-in-place**: `$unwind` + regroup is the canonical,
  index-friendlier shape and reads clearly. `$map`/`$reduce` on the array avoids the
  fan-out but is harder to follow — I use it only in `$facet`, where the documents must
  stay whole.
- **`$limit` before `$lookup`** is the one performance decision that actually matters
  here: joining after limiting is O(limit) lookups instead of O(customers).
- **Tie-breaks everywhere sorting feeds a limit or a client**: unstable order is a
  latent bug. Costs nothing, prevents flaky dashboards and flaky tests alike.
- **`$bucket` default `'huge'`**: an out-of-range value would otherwise abort the whole
  pipeline. The default bucket only materializes when something lands in it — an empty
  `'huge'` never appears.
- **Computed totals, never stored**: keeps the collection normalized; the tradeoff is
  recomputation per query, which for dashboard-scale data is fine and for large scale
  argues for a materialized rollup (an `$merge` into a summary collection on a schedule).

## Complexity

- Each pipeline is O(orders) for the scan/unwind, O(n log n) for the sort. `$unwind`
  multiplies document count by items-per-order transiently.
- `topCustomers` limits before the join, so the `$lookup` is O(limit).
- Without indexes these are collection scans; `placedAt` and `status` indexes would let
  `$match`/`$sort` use them — a natural segue into exercise 03.

## What interviewers probe next

- *"Why the double `$group` — isn't one enough?"* — One group after `$unwind` conflates
  line items with orders: counts and averages come out wrong. Rebuild the order first.
- *"Could you do `revenueByMonth` without `$unwind`?"* — Yes: `$addFields` the
  `ORDER_TOTAL` expression, then group by month. `$unwind` is only mandatory when you
  need per-item grouping (like `categoryStats`).
- *"How would this scale to millions of orders per month?"* — Precompute with a scheduled
  `$merge`/`$out` rollup, or an on-write incremental update; serve the dashboard from the
  summary collection. Index `status` + `placedAt` to keep the `$match`/`$sort` cheap.
- *"What if two `$facet` sub-pipelines are both expensive?"* — `$facet` runs them over
  one pass of the input but buffers results in memory (16 MB doc limit). Split into
  separate queries if any facet can grow unbounded (e.g. don't put an unlimited list
  in a facet).
