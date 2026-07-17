# 02 — Mini Typed Client

**Difficulty**: Mid-Senior · **Time box**: 55–70 min · **Topics**: zod contracts, single source of truth, Express 5, Result types, response validation, contract drift

## Statement

A `Note` service has two sides: an Express server that stores notes and a TypeScript
client that calls it. In most codebases each side keeps its own copy of the types, and
they drift — the client reads `note.createdAt` from a response that no longer has it, and
the `undefined` propagates until something far away throws.

Build the slice the way it should be structured: **one module owns the schema, and both
sides are consumers.** The contract lives in `src/contract.ts` as zod schemas whose
inferred types are the only `Note` types in the codebase. The server validates every
request against them; the client validates every *response* against them — because a
typed client that trusts the wire is just `any` with extra steps.

The client never throws on an HTTP error. Every method returns a `Result<T>` — a
discriminated union the caller must inspect — so a `404`, a validation `400`, a network
failure, and a contract violation are all *values*, each distinguishable from the others.

The exercise spans three source files (plus `src/index.ts`, which re-exports all three):

- **`src/contract.ts`** — zod schemas + inferred types. Single source of truth.
- **`src/server.ts`** — `createServer(repo)` + an in-memory `createRepo()`.
- **`src/client.ts`** — `createClient({ baseUrl, fetchImpl })` returning `Result`-typed
  methods.

> **Stub note**: `src/contract.ts` exports placeholder schemas whose initializer throws
> `Not implemented` at module load. Importing `../src/index.js` therefore throws until you
> implement the contract — that is why every test starts red.

## Requirements

### Contract (`src/contract.ts`)

1. `NoteSchema`: `{ id: uuid string, title: 1–200 chars, body: string, createdAt: ISO-8601 datetime string }`.
2. `CreateNoteInputSchema`: `{ title, body }` — no `id`, no `createdAt` (the server assigns both).
3. `ApiErrorSchema`: `{ error: { message: string, status: number, issues?: { path: (string | number)[], message: string }[] } }`. Every non-2xx response conforms to it.
4. Export the inferred types (`Note`, `CreateNoteInput`, `ApiError`, …) via `z.infer` — types are derived from schemas, never written twice.

### Server (`src/server.ts`)

5. `createRepo(): NoteRepo` — in-memory store. `createServer(repo: NoteRepo)` returns an Express app (JSON body parsing enabled).
6. `POST /notes` — validate the body with `CreateNoteInputSchema`; `400` with the zod issues mapped into the `ApiError` shape on failure; `201` with the created `Note` (server assigns `id` + `createdAt`) on success.
7. `GET /notes` — `200` with a `Note[]`.
8. `GET /notes/:id` — `200` with the `Note`, or a typed `404` `ApiError`.
9. `DELETE /notes/:id` — `204` with no body on success, or a typed `404` `ApiError` for an unknown id.
10. Success bodies are serialized through the contract schema, so a route cannot accidentally return an off-contract body. A malformed JSON request body is a `400`, not a crash.

### Client (`src/client.ts`)

11. `createClient({ baseUrl, fetchImpl = fetch })` with methods `createNote(input)`, `getNote(id)`, `listNotes()`, and `deleteNote(id)`, each returning `Promise<Result<T>>` where

    ```ts
    type Result<T> =
      | { ok: true; data: T }
      | { ok: false; status: number; error: string; issues?: ResultIssue[] }
    ```

12. **The client never throws on an HTTP error.** Non-2xx responses become `{ ok: false, status }` with the server's `ApiError` message and issues when the body parses as one, or a generic message otherwise. A network / connection failure becomes **`status: 0`** (`NETWORK_ERROR_STATUS`).
13. **Every success body is validated** against the contract schema for that method. A `2xx` whose body does not conform returns **`{ ok: false, status: -1 }`** (`CONTRACT_VIOLATION_STATUS`) with an error naming what drifted.
14. `deleteNote` resolves to `{ ok: true, data: undefined }` on a `204` (no body to validate).
15. Fully typed from the contract: no `any`, no unvalidated casts of response bodies. Path parameters are URL-encoded.

## Edge cases you must handle

- `createNote` with an empty `title` → the client surfaces `status: 400` **and** the zod issues (with the `title` path).
- `getNote` / `deleteNote` on an unknown id → typed `404` through the `Result`.
- A `create → get → list → delete` round trip: after delete, `getNote` is a `404`.
- A server that returns a `Note` **missing a field** (a drifted upstream) → `status: -1`, error mentions the missing field — proving the client validates responses, not just claims to.

## Constraints

- Only the provided deps: `express` 5, `zod` v3, built-in `fetch`. No other libraries.
- Strict TypeScript (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`): all files — stubs and solution — must typecheck with no `any` / `@ts-ignore`.
- No shape may be declared twice: server and client import from `contract.ts`.
- Tests boot the real server on an ephemeral port (`app.listen(0)`) and use real `fetch` — no mocking. Your server must close cleanly (no dangling handles).

## Example

```ts
const server = createServer(createRepo()).listen(0)
const client = createClient({ baseUrl: `http://127.0.0.1:${port(server)}` })

const created = await client.createNote({ title: 'Shopping', body: 'milk, eggs' })
if (!created.ok) throw new Error(created.error)
created.data.id // server-assigned uuid

const missing = await client.getNote('does-not-exist')
// { ok: false, status: 404, error: "note 'does-not-exist' not found" }
```

## What a strong answer looks like

- The contract module is the only place a `Note` shape is written; server and client both
  `z.infer` from it — a contract change is one edit that fails both sides at compile time.
- The server maps zod issues into its own stable `ApiError` wire shape instead of leaking
  zod's internal error format to clients, and every error path goes through one helper.
- The client has one `request()` core — fetch → classify (network / HTTP error / contract
  violation / ok) → validated `Result` — and the four methods are one-liners on top.
- Failure channels are distinguishable by the caller: HTTP status vs `0` vs `-1` are
  documented, exported constants, not stringly-typed guesswork.
- Response validation is understood as the runtime counterpart of the static types: the
  drift test is the proof the client catches an off-contract body instead of propagating
  `undefined`.

## Run

- `pnpm vitest run packages/07-capstones/exercises/mid/02-mini-typed-client` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/07-capstones/exercises/mid/02-mini-typed-client` verifies the reference.
