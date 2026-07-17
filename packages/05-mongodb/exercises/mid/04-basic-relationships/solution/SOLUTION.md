# Solution notes — Basic Relationships (Joins)

## Approach

Two implementations of the same inner join, chosen deliberately.

1. **`ordersWithCustomer` (server-side).** `$lookup` pulls matching customers into a
   `customer` array on each order. `$unwind: '$customer'` flattens that array to a single
   document — and, crucially, *drops* orders whose array is empty because no
   `preserveNullAndEmptyArrays` is set. That is the inner-join behavior. `$sort` then
   `$project` shapes the output to `{ orderId, amount, customerName }` and removes `_id`.
2. **`joinManually` (app-side).** Fetch both collections (in parallel), build a
   `Map<_id, Customer>`, then walk the orders once, looking each customer up in O(1) and
   skipping orphans. Same rows, same order, same drop rule.

## Key decisions & tradeoffs

- **The `$unwind` choice is the join semantics.** Plain `$unwind` = inner join (orphans
  dropped). `$unwind: { path: '$customer', preserveNullAndEmptyArrays: true }` = left join
  (orphan kept, `customer` absent → `customerName` would need a `$ifNull`). I picked inner
  join and made `joinManually` match with an explicit `if (!customer) continue`, so the two
  implementations are provably equivalent. Leaving one as a left join and the other inner
  is the classic silent divergence.
- **`Map` over nested scan.** Looking each order's customer up in a `Map` is O(orders +
  customers). A `customers.find(c => c._id === order.customerId)` inside the loop is
  O(orders × customers) — the exact accidental-quadratic the rubric flags.
- **`Promise.all` for the two reads.** They're independent, so serializing them just adds
  latency.

## `$lookup` vs manual join — when to reach for which

- **`$lookup`**: the join stays in the database, so only the final joined rows cross the
  wire and it's a single round-trip. Best when the result is large relative to the inputs,
  or when you want to keep filtering/grouping on the joined shape in the same pipeline. Cost:
  it's harder to cache the two collections independently, and a `$lookup` on an unindexed
  `foreignField` is a per-order collection scan of the foreign collection.
- **Manual join**: trivially cacheable (each collection can be fetched/memoized on its own),
  easy to unit-test, and lets you join against data that isn't even in Mongo. Cost: a second
  round-trip and the raw documents travel to the app, which is wasteful when the join is
  highly selective.
- Rule of thumb: join in the database when the database can throw away most of the data;
  join in the app when you'd be shipping roughly the same bytes either way and value
  cacheability/testability.

## Complexity

- `ordersWithCustomer`: server-side; with an index on `customers._id` (the default) each
  lookup is O(log m), total O(orders · log m).
- `joinManually`: O(orders + customers) after two O(n) reads.

## What interviewers probe next

- *"Make it a left join."* — Add `preserveNullAndEmptyArrays: true` to `$unwind` and a
  `$ifNull: ['$customer.name', null]` (or a sentinel) in the project; mirror it in the
  manual path by not skipping the orphan.
- *"The `$lookup` is slow — why?"* — Almost always a missing index on the `foreignField`.
  Here `_id` is indexed by default; a lookup on a non-`_id` field needs one created.
- *"Which would you ship?"* — Depends on selectivity and caching needs; the point is that
  you can name the tradeoff rather than defaulting to one.
