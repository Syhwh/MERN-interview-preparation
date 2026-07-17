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

### Handling invalid query values — documented decision

This implementation **coerces invalid values to safe defaults rather than returning 400**
(chosen for consistency; the alternative — rejecting with a 400 + issues — is equally
defensible and is what the senior REST exercise does):

- non-integer / < 1 `page` → `1`
- non-integer `limit` → `10`; out-of-range `limit` → clamped into `1..100`
- unknown sort field or bad direction → sorting is skipped (original order kept)

The response always echoes the effective `page`/`limit` so the client sees what was used.

## Edge cases you must handle

- `limit=0` → clamped to 1; `limit=999` → clamped to 100; `limit=abc` → default 10
- `page=0`, `page=-3`, `page=abc` → coerced to 1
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

## What a strong answer looks like

- Each parameter parsed by a small, named helper (`parsePage`, `parseLimit`, `parseSort`)
  — not one tangled block of `if`s.
- A single, explicit, documented policy for bad input (coerce vs 400) applied uniformly,
  and the effective values echoed back.
- Numeric vs lexical sort handled correctly, with the sortable fields allow-listed
  (never `item[req.query.sort]` straight from user input).
- Filtering applied before pagination so `total`/`totalPages` describe the filtered set.
- The injected array treated as immutable — copies for filter/sort, the original left
  untouched (verified by a test).

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/03-query-and-pagination` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/03-query-and-pagination` verifies the reference.
