# 03 — Simple Aggregation

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: aggregation pipeline, $match, $group, $sum/$avg, $dateToString, $sort, $project

## Statement

Finance wants two rollups off the `orders` collection: revenue per product category, and
revenue per calendar month. Both count **only paid orders** — `pending` and `cancelled`
never contribute. You'll build each as a single aggregation pipeline and return clean rows
with no `_id` leaking through.

The stored document:

```ts
{ _id: number, category: string, amount: number,
  status: 'paid' | 'pending' | 'cancelled', createdAt: Date }
```

## Requirements

1. `totalsByCategory(coll)` → `{ category, count, total, avg }[]`
   - Pipeline shape: `$match` (paid only) → `$group` by category → `$sort`.
   - `count` = number of paid orders, `total` = `$sum` of `amount`, `avg` = `$avg` of
     `amount`.
   - Sorted by `total` **descending**, ties broken by `category` ascending.
   - A category with **no paid orders is absent** from the output.
2. `monthlyRevenue(coll)` → `{ month: 'YYYY-MM', total }[]`
   - Group paid orders by calendar month (UTC) using `$dateToString`, summing `amount`.
   - Sorted by `month` ascending.

Both functions must `$project` away the group `_id` and emit exactly the documented keys.

## Edge cases you must handle

- `pending` / `cancelled` orders never contribute to counts, totals, or averages
- A category whose only orders are non-paid does not appear in `totalsByCategory`
- No paid orders at all → both functions return `[]`
- Output rows carry **no `_id`** key

## Constraints

- Strict TypeScript; no `any`.
- Each function is a **single aggregation pipeline** — no fetching to the app and reducing
  in JS.
- Month bucketing uses `$dateToString` with an explicit `'UTC'` timezone so the boundary is
  environment-independent.

## Example

```ts
await totalsByCategory(coll)
// [ { category: 'electronics', count: 2, total: 150, avg: 75 },
//   { category: 'books',       count: 3, total: 60,  avg: 20 } ]

await monthlyRevenue(coll)
// [ { month: '2026-01', total: 130 },
//   { month: '2026-02', total: 80  } ]
```

## What a strong answer looks like

- `$match` **first** so the group only sees paid orders — filtering before grouping is both
  correct and lets an index help
- `count`, `total`, `avg` all computed in the one `$group` (`$sum: 1`, `$sum: '$amount'`,
  `$avg: '$amount'`) rather than a second pass
- Empty categories fall out naturally — `$group` only emits buckets that have documents, so
  no post-filtering is needed
- `$dateToString` with an explicit `timezone: 'UTC'` — month boundaries that don't shift
  with the server's locale
- A final `$project` renames `_id` → `category` / `month` and drops `_id`, so the API shape
  is decided in the pipeline, not patched in JS

## Run

- `pnpm vitest run packages/05-mongodb/exercises/mid/03-simple-aggregation` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/mid/03-simple-aggregation` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give it
  a couple of minutes; subsequent runs reuse the cache.
