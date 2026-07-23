# 02 — E-commerce Aggregation Pipelines

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: aggregation framework, $unwind/$group, $lookup, $facet, $bucket, computed fields

## Statement

The analytics dashboard for your store currently pulls every order into Node and reduces
it with JavaScript. It's slow, it's wrong under load, and the numbers drift from what
finance computes. You're moving the four dashboard widgets into MongoDB aggregation
pipelines, where the database does the math and the app receives finished rows.

Two collections, seeded by the tests with a fixed, deterministic dataset:

```ts
// customers: { _id: string, name: string }
// orders:    { _id: string, customerId: string,
//              status: 'paid' | 'pending' | 'cancelled',
//              items: [{ sku: string, category: string, qty: number, unitPriceCents: number }],
//              placedAt: Date }
```

An order's value is the sum of `qty * unitPriceCents` over its items — it is **not**
stored; every pipeline computes it. All money is integer cents. Only `'paid'` orders
count as revenue.

## Requirements

1. `revenueByMonth(orders)` → `[{ month: 'YYYY-MM', revenueCents, orderCount }]`, paid
   orders only, sorted chronologically. Compute item revenue with `$unwind` + `$group`
   (`$multiply` inside a `$sum`) and derive the month key with `$dateToString`. A month
   with no paid orders must simply be absent — never a zero row.
2. `topCustomers(db, limit)` → the `limit` biggest spenders:
   `[{ customerId, name, totalSpentCents, orders }]`, paid orders only, sorted by
   `totalSpentCents` descending with a **deterministic tie-break** (customerId
   ascending). The name comes from a `$lookup` into `customers` (+ `$unwind` +
   `$project`).
3. `categoryStats(orders)` → per category, paid orders only, sorted by category:
   `[{ category, totalQty, revenueCents, avgOrderValueCents }]`, where
   `avgOrderValueCents` is the average of that category's per-order revenue, rounded to
   an integer (`$round`).
4. `orderFacets(orders)` → **one pipeline with a single `$facet`** over ALL orders
   (any status) returning:
   - `byStatus`: `[{ _id: status, count }]`, sorted by `_id`
   - `priceBuckets`: `$bucket` on the computed order total, boundaries
     `[0, 5000, 20000, 100000]`, default bucket `'huge'`
   - `recentOrders`: the 5 newest orders as `[{ _id, placedAt, totalCents }]`

## Edge cases you must handle

- Cancelled and pending orders contribute nothing to revenue, top customers, or
  category stats
- A month with paid orders removed disappears from `revenueByMonth` entirely
- `topCustomers` with `limit` smaller than the customer count truncates *after* sorting
- Equal spenders are ordered by `customerId` — the result is reproducible run-to-run
- `avgOrderValueCents` rounds (86600 / 6 → 14433, not 14433.33…)
- An empty `'huge'` bucket does not appear; a qualifying order makes it appear

## Constraints

- **Each function is exactly one aggregation pipeline** — one `aggregate()` call,
  and the only JavaScript allowed afterwards is `toArray()` (or picking the single
  `$facet` document out of it). No `.map`, no arithmetic, no sorting in Node.
- No `$where`, no JavaScript expressions inside the pipeline.
- Order totals are computed in the pipeline (`$multiply`/`$sum`, or `$map` + `$sum`) —
  never precomputed into the collection.

## Example

```ts
await revenueByMonth(orders)
// [ { month: '2024-01', revenueCents: 33000, orderCount: 4 },
//   { month: '2024-02', revenueCents: 36000, orderCount: 5 },
//   ... ]

await topCustomers(db, 2)
// [ { customerId: 'c1', name: 'Ada Lovelace', totalSpentCents: 32500, orders: 5 },
//   { customerId: 'c2', name: 'Grace Hopper', totalSpentCents: 31000, orders: 3 } ]
```

## What a senior answer looks like

- `$match: { status: 'paid' }` is the **first** stage wherever it applies — filter
  before you fan out with `$unwind`, not after
- Knows the double-`$group` shape: after `$unwind`, re-group by order `_id` first to
  recover per-order totals, then group again by month/customer/category — and can
  explain why counting after a naive single `$group` counts items, not orders
- `$sort: { totalSpentCents: -1, _id: 1 }` — reaches for the tie-break unprompted,
  because unstable analytics output is a bug report waiting to happen
- `$lookup` placed **after** `$group` + `$limit`, so it joins a handful of rows, not
  every order
- In `$facet`, computes the order total once as a reusable expression and knows each
  sub-pipeline receives the same input documents independently
- Fields named in a final `$project` so the pipeline's output *is* the API contract —
  no `_id` leaking where the contract says `month` or `customerId`

## Run

- `pnpm vitest run packages/05-mongodb/exercises/senior/02-aggregations` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/senior/02-aggregations` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give
  it a couple of minutes; subsequent runs reuse the cache.
