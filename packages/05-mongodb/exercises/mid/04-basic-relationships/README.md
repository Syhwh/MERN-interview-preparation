# 04 — Basic Relationships (Joins)

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: $lookup, $unwind, $project, application-side joins, inner-join semantics

## Statement

Orders reference customers by id across two collections. The reporting screen needs each
order paired with its customer's name. You'll build it **two ways** — once server-side with
a `$lookup` pipeline, and once with two queries joined in the application — so you can speak
to the tradeoff between them.

Stored documents:

```ts
// orders
{ _id: number, customerId: number, amount: number }
// customers
{ _id: number, name: string }
```

Both functions return `{ orderId, amount, customerName }[]` sorted by `orderId`.

## Requirements

1. `ordersWithCustomer(db)` — a **single aggregation pipeline**: `$lookup` from
   `customers` on `customerId` → `_id`, `$unwind` the joined array, `$project` to
   `{ orderId, amount, customerName }`. Sorted by `orderId`.
2. `joinManually(db)` — the **same result** from two queries (`orders`, `customers`) plus
   an in-memory join. Index the customers by `_id` so the join is O(orders), not O(n×m).

## Decision (record before you implement)

Two modeling decisions sit behind this exercise; record both in `DECISION.md` before you
code:

- **Storage model — embed vs reference.** These functions join two collections
  (reference); an alternative denormalizes the customer name onto each order (embed) and
  skips the join. The exported contract — `{ orderId, amount, customerName }[]` — is
  **identical either way**, so the suite fixes a reference layout and cannot observe this
  choice. `DECISION.md` is where you reason about it: one live name vs a per-order
  snapshot, rename cost vs read locality.
- **Orphan policy — drop vs preserve.** An order whose `customerId` matches no customer is
  either dropped (inner join) or kept with a `null`/placeholder name (left join). **This
  exercise fixes drop**: plain `$unwind` (no `preserveNullAndEmptyArrays`) removes the
  empty lookup array, `joinManually` skips unmatched orders, and **both functions must
  agree exactly**. The suite grades that inner-join outcome; `DECISION.md` is where you
  defend drop and say when you'd preserve instead.

## Edge cases you must handle

- An order referencing a non-existent customer → dropped from both results
- A customer with no orders → contributes no rows
- No orders at all → both return `[]`
- Both functions produce **identical** output on the same data

## Constraints

- Strict TypeScript; no `any`.
- `ordersWithCustomer` is one pipeline — no second query, no app-side stitching.
- `joinManually` builds a `Map` keyed by customer `_id` — no nested scan per order.

## Example

```ts
await ordersWithCustomer(db)
// [ { orderId: 1, amount: 100, customerName: 'Alice' },
//   { orderId: 2, amount: 50,  customerName: 'Bob'   },
//   { orderId: 3, amount: 25,  customerName: 'Alice' } ]
// (an order pointing at a deleted customer does not appear)

await joinManually(db)   // identical output
```

## Run

- `pnpm vitest run packages/05-mongodb/exercises/mid/04-basic-relationships` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/mid/04-basic-relationships` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give it
  a couple of minutes; subsequent runs reuse the cache.
