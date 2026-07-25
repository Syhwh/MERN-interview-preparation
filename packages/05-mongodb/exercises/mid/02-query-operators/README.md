# 02 — Query Operators

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: query operators, filtering, sort/limit/skip, literal text search

## Statement

A `products` collection backs a small storefront. You're implementing the read queries the
catalog UI calls: a price-range filter, a tag filter, a name search box, an "on sale or
premium" shelf, and a generic sort-and-paginate helper. Each function receives the
`products` `Collection` directly and returns plain `Product[]`.

The stored document:

```ts
{ _id: number, name: string, price: number, tags: string[], onSale: boolean, premium: boolean }
```

`_id` is a plain number here (not an ObjectId) so the queries stay the focus.

## Requirements

1. `findInPriceRange(coll, min, max)` — products with `price` between `min` and `max`
   **inclusive**. Sorted by ascending `_id`.
2. `findByTags(coll, tags)` — products whose `tags` array contains **at least one** of the
   given values. An empty `tags` list matches nothing. Sorted by ascending `_id`.
3. `searchByName(coll, term)` — **case-insensitive substring** match on `name`. The term
   is a **literal**: characters like `.` or `(` must match themselves, never act as
   pattern syntax. Sorted by ascending `_id`.
4. `findOnSaleOrPremium(coll)` — products that are `onSale` **or** `premium`.
   Sorted by ascending `_id`.
5. `queryProducts(coll, { sort?, limit?, skip? })` — all products, optionally sorted by
   `{ field, direction }` (direction `1`/`-1`), then paginated (`skip` applied before
   `limit`). With no options, returns every product.

## Edge cases you must handle

- `findInPriceRange` with no matches → `[]`
- `findByTags([])` → `[]` (matches nothing, not everything)
- `searchByName` with no matches → `[]`
- `searchByName('2.0')` matches the literal `2.0` only — **not** `2A0` (the `.` must not
  act as "any character")
- `searchByName('(')` — an otherwise-invalid regex fragment must be treated as a literal,
  not throw
- `queryProducts()` with no options → all products

## Constraints

- Strict TypeScript; no `any`.
- Use MongoDB query operators — don't fetch everything and filter in JS.

## Example

```ts
await findInPriceRange(coll, 15, 60)   // products priced 15–60, by _id
await findByTags(coll, ['electronics'])// products tagged electronics
await searchByName(coll, 'widget')     // case-insensitive name match
await findOnSaleOrPremium(coll)        // the "deals" shelf
await queryProducts(coll, { sort: { field: 'price', direction: -1 }, limit: 3 })
```

## Run

- `pnpm vitest run packages/05-mongodb/exercises/mid/02-query-operators` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/mid/02-query-operators` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give it
  a couple of minutes; subsequent runs reuse the cache.
