# 03 — Query & Pagination

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: query parsing, offset pagination, sorting, filtering, defensive coercion

## Statement

A collection endpoint is only useful once it paginates, sorts, and filters. Build
`GET /items` over an injected in-memory collection, driven entirely by the query string,
returning a stable response envelope the client can render a paged table from.

```ts
createApp(items: readonly Item[]): Express
```

An item is `{ id: string, name: string, qty: number }`. The app never mutates the array
it was given, and never calls `app.listen`.

The response is:

```ts
{ items: Item[], page: number, limit: number, total: number, totalPages: number }
```

## Requirements

`GET /items` supports four independent, combinable query parameters:

1. **`?page`** — 1-based page number. Default `1`. Must be an integer ≥ 1.
2. **`?limit`** — page size. Default `10`. Clamped to the range `1..100`.
3. **`?sort`** — `field:dir`, where `field` is one of `id | name | qty` and `dir` is
   `asc | desc` (dir defaults to `asc`). Numeric fields sort numerically, string fields
   lexically.
4. **`?search`** — case-insensitive substring match against `name`. Filtering happens
   **before** pagination, so `total` reflects the filtered set.

Response fields:
- `items` — the current page's slice (empty array when the page is past the end).
- `page`, `limit` — the *effective* values actually used (echo back after coercion).
- `total` — number of items after `search` filtering.
- `totalPages` — `ceil(total / limit)`, or `0` when `total` is `0`.

## Decision (record before you implement)

Invalid or out-of-range query values — `?limit=abc`, `?limit=999`, `?page=0`, an unknown
`?sort` field — force a policy choice you must make **before** coding and record in
`DECISION.md`:

- **Coerce / clamp** to a safe value, serve `200`, and echo the effective `page`/`limit`.
- **Reject with `400`** and a machine-readable `issues` list.

Apply your choice **uniformly** across every parameter. The suite accepts either branch;
`DECISION.md` is where you defend the one you picked and name what would change it. The
one behavior fixed regardless of choice: the response echoes the effective `page`/`limit`
(coerce) or names the offending fields (400), and an unknown sort field or bad direction
is always ignored (original order kept) rather than erroring.

## Edge cases you must handle

- `limit=0`, `limit=999`, `limit=abc` and `page=0`, `page=-3`, `page=abc` each resolve
  per your recorded policy (clamped/defaulted with `200`, or rejected with `400`)
- A page past the end → `items: []` but `page`/`total`/`totalPages` still correct
- Empty source → `total: 0`, `totalPages: 0`, `items: []`
- `sort` with an unknown field or a bad direction → ignored, original order preserved
- `qty` sorted numerically (25 after 9, not before it)
- `search` is case-insensitive and narrows `total`
- The injected `items` array is never mutated

## Constraints

- No query-parsing library — read `req.query` and coerce by hand.
- Never mutate the injected `items` array (filter/slice/spread produce copies; sort a
  copy, not the original).
- Deterministic output for a given query.
- Don't call `app.listen`.

## Example

```ts
const app = createApp(twentyFiveItems)

// GET /items                       → { items: [...10], page: 1, limit: 10, total: 25, totalPages: 3 }
// GET /items?page=3&limit=10       → { items: [...5],  page: 3, limit: 10, total: 25, totalPages: 3 }
// GET /items?sort=qty:desc         → items ordered by qty, highest first
// GET /items?search=apple          → only items whose name contains "apple" (case-insensitive)
// GET /items?limit=999             → limit clamped to 100
// GET /items?page=99               → { items: [], page: 99, total: 25, totalPages: 3 }
```

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/03-query-and-pagination` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/03-query-and-pagination` verifies the reference.
