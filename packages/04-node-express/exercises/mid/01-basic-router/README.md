# 01 — Basic Router (in-memory items resource)

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: Express 5 routing, REST semantics, hand-rolled validation, in-memory state

## Statement

Build a small CRUD resource for `items` backed by an in-memory store. No database,
no validation library — the point is idiomatic Express routing, correct REST status
codes, and validation you write by hand.

Export a single factory:

```ts
createApp(): Express
```

It returns a configured Express app (never call `app.listen` — the tests drive it with
supertest). All storage lives inside the factory closure, so two `createApp()` calls
never share state.

An item is `{ id: string, name: string, qty: number }`. `id` is server-generated.

Errors use a consistent JSON envelope: `{ error: { message, status } }`.

## Requirements

1. **`GET /items`** — 200 with a JSON array of all items (`[]` when empty).
2. **`GET /items/:id`** — 200 with the item, or **404** `{ error: { message, status } }`
   when the id is unknown.
3. **`POST /items`** — validate the body by hand:
   - `name` — required, must be a non-empty string (reject `''` and whitespace-only).
   - `qty` — optional; if present must be a non-negative integer; defaults to `0`.
   - On failure → **400** with a clear JSON error message.
   - On success → **201** with the created item (generated `id` included).
4. **`PUT /items/:id`** — full replace. **404** if the id doesn't exist; otherwise the
   same body validation as POST, then 200 with the replaced item (its `id` is preserved,
   an omitted `qty` resets to the default).
5. **`DELETE /items/:id`** — **204** with no body, and **idempotent**: deleting a
   missing id still returns 204.

## Edge cases you must handle

- POST with missing / empty / whitespace-only / non-string `name` → 400
- POST with negative, fractional, or non-number `qty` → 400
- `qty` omitted → defaults to 0
- GET / PUT on an unknown id → 404 JSON
- PUT with an invalid body on an existing id → 400
- DELETE twice, and DELETE on an id that never existed → 204 both/each time

## Constraints

- No validation library (no zod) — write the checks yourself.
- No external persistence — a `Map` (or similar) inside the closure. No module-level
  mutable state.
- Do not call `app.listen`; return the app from `createApp`.

## Example

```ts
const app = createApp()

// POST /items {"name":"widget"}          → 201 { id, name: 'widget', qty: 0 }
// GET  /items                            → 200 [ { id, name: 'widget', qty: 0 } ]
// GET  /items/<id>                       → 200 { ... }
// GET  /items/missing                    → 404 { error: { message, status: 404 } }
// PUT  /items/<id> {"name":"w2","qty":5} → 200 { id, name: 'w2', qty: 5 }
// DELETE /items/<id>  (twice)            → 204, 204
```

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/01-basic-router` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/01-basic-router` verifies the reference.
