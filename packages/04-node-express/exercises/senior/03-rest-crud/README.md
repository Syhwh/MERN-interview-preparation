# 03 — Tasks REST Resource

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: REST semantics, zod validation, cursor pagination, dependency injection, Express 5 error funnel

## Statement

Design and build a `tasks` resource the way you'd want to find it in a codebase you
inherit: validated at the edge with zod, storage injected behind an interface (so the
in-memory version you also write could be swapped for Postgres without touching a
route), cursor-paginated (offset pagination breaks under concurrent writes), and with
**every** response — success, validation failure, 404, malformed JSON, unknown route —
speaking consistent `application/json`.

```ts
createApp(repo: TaskRepo): Express
createInMemoryRepo(): TaskRepo
```

A task: `{ id: string, title: string, priority: 'low'|'med'|'high', tags: string[], createdAt: string }`
— `id` (UUID) and `createdAt` (ISO 8601) are server-generated.

Error envelopes: `{ error: { message, status } }` for plain failures, plus an
`issues: [{ path, message }]` array on validation failures. This shape is part of the
contract — clients program against it.

## Requirements

1. **`POST /tasks`** — body validated by zod, `.strict()` (unknown keys rejected):
   `title` non-empty string ≤ 200; `priority` in `'low'|'med'|'high'`, default
   `'med'`; `tags` array of non-empty strings, ≤ 10 entries, all unique, default
   `[]`. Failure → 400 with
   `{ error: { message: 'Validation failed', status: 400, issues: [{ path, message }] } }`
   (`path` is the dotted path, e.g. `'title'` or `'tags.2'`). Success → **201** with
   a `Location: /tasks/<id>` header and the created entity.
2. **`GET /tasks`** — pagination + filtering:
   - `?limit=` integer 1–100, default 20; `?cursor=` opaque (it is the `id` of the
     last item of the previous page); `?priority=`, `?tag=` filters (combinable).
   - Response `{ items: Task[], nextCursor: string | null }` — `null` means last page.
   - Ordering is **deterministic**: by `createdAt`, then `id` as tie-breaker (many
     tasks can share a millisecond).
   - Invalid query values (limit 0, 101, non-numeric) → 400 with issues.
   - A cursor that doesn't resolve under the current filters → 400.
3. **`GET /tasks/:id`** — 200 with the task, or 404 `{ error: { message, status } }`.
4. **`PATCH /tasks/:id`** — partial zod schema: same field rules, **at least one field
   required** (`{}` → 400), unknown fields rejected (`.strict()`), 404 for a missing
   id, 200 with the updated entity.
5. **`DELETE /tasks/:id`** — **204 always**, even when the id never existed: DELETE is
   idempotent, and the second delete succeeding-as-no-op is the contract.
6. **Malformed JSON body** → 400 `{ error: { message: 'Malformed JSON body', status: 400 } }`
   — the `express.json()` parse error must be caught by the central error handler,
   never crash the process.
7. **Unknown route** → 404 JSON (no Express HTML error page).
8. Every response has `Content-Type: application/json` (except 204). Handlers are
   async and lean on **Express 5's native rejected-promise forwarding** to the central
   error handler — no try/catch per route.
9. `createInMemoryRepo()` implements the `TaskRepo` interface you design (create /
   get / update / delete / list). Routes must depend only on the interface.

## Edge cases you must handle

- `title` empty, `title` of 201 chars, wrong `priority`, 11 tags, duplicate tags
- Unknown body key on POST and PATCH → 400 (strict schemas)
- `PATCH {}` → 400 "at least one field"
- PATCH/GET on a nonexistent id → 404; DELETE on one → 204
- Deleting twice → 204 both times
- Pagination walk: 25 tasks, `limit=10` → pages of 10/10/5, no overlap, no loss,
  `nextCursor: null` only on the last page
- Filters + pagination interact correctly (`nextCursor` respects the filter)
- Unknown/stale cursor → 400, not a 500 or empty page
- `limit=0`, `limit=101`, `limit=abc` → 400 with issues
- Malformed JSON body → 400; unknown route → 404 — both JSON

## Constraints

- Validation with zod v3 only at the HTTP edge; the repo trusts its inputs.
- The repo interface is `Promise`-based even though the implementation is in-memory —
  the contract must survive a real database.
- No global mutable state: all storage lives inside the repo instance.
- Don't serialize errors with zod's default `.format()` — produce the exact
  `{ path, message }` shape above.

## Example

```ts
const app = createApp(createInMemoryRepo())

// POST /tasks {"title":"ship it"}                → 201, Location: /tasks/<id>,
//   body { id, title: 'ship it', priority: 'med', tags: [], createdAt }
// GET /tasks?limit=2                              → { items: [t1, t2], nextCursor: t2.id }
// GET /tasks?limit=2&cursor=<t2.id>               → { items: [t3, ...], ... }
// PATCH /tasks/<id> {"bogus":1}                   → 400 with issues [{ path: 'bogus', ... }]
// DELETE /tasks/<id> (twice)                      → 204, 204
```

## What a senior answer looks like

- Repo interface first, routes second — and the routes never reach around it
- Cursor pagination justified (stable under concurrent inserts/deletes) with a
  documented failure mode: a deleted cursor row → 400, ask the client to restart
- Deterministic ordering with an explicit tie-breaker — knows `createdAt` alone is
  not a total order
- One zod schema per operation (create vs patch vs query), derived from shared field
  schemas rather than copy-pasted; `z.coerce.number()` for query strings
- 201 + `Location`, 204 with no body, idempotent DELETE — REST semantics chosen
  deliberately, not cargo-culted
- A single error funnel: async route throws (including the repo's cursor error and
  body-parser's `SyntaxError`) all render through one 4-arg error handler

## Run

- `pnpm vitest run packages/04-node-express/exercises/senior/03-rest-crud` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/senior/03-rest-crud` verifies the reference.
