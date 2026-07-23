# 02 — Typed API Client

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: zod contracts, single source of truth, Express 5, Result types, response validation, contract drift

## Statement

Two teams share the `/users` API: platform owns the Express service, product owns the
TypeScript client that calls it. Both currently keep their own copy of the types, and
they have drifted twice this quarter — the last incident shipped a client that read
`user.email` from a response that no longer had one, and the `undefined` propagated
three services deep before anything threw.

You are asked to build the slice the way a senior structures a shared contract: **one
module owns the schema, and both sides are consumers.** The server validates every
request against it; the client validates every *response* against it, because a typed
client that trusts the wire is just `any` with extra steps.

The exercise spans three source files (plus `src/index.ts`, which re-exports all
three):

- **`src/contract.ts`** — zod schemas and their inferred types. This is the single
  source of truth; neither server nor client declares a shape of its own.
- **`src/server.ts`** — `createServer(repo)` returns an Express app implementing the
  API below, plus an in-memory `createRepo()`. It also serves one deliberately
  contract-violating route (`GET /users/:id/legacy`) that returns a user **missing a
  field** — it simulates a drifted legacy server so the client's response validation
  can be proven, not just claimed.
- **`src/client.ts`** — `createClient({ baseUrl, fetchImpl = fetch })` returns a fully
  typed client that never throws: every method returns a `Result<T>`.

> **Stub note**: `src/contract.ts` exports placeholder schemas whose initializer
> throws `Not implemented` at module load. Importing `../src/index.js` therefore
> throws until you implement the contract — that is the intended failing state of
> the stub, and it is why every test starts red.

## Requirements

### Contract (`src/contract.ts`)

1. `UserSchema`: `{ id: uuid string, email: email string, name: 1–100 chars, role: 'admin' | 'member' }`.
2. `CreateUserInputSchema`: like `UserSchema` without `id`; `role` **defaults to
   `'member'`** when omitted.
3. `UpdateUserInputSchema`: all three mutable fields optional, **strict** (unknown
   keys rejected), and **at least one key required** — "at least one" is a constraint
   the type system cannot express; the schema must.
4. `ApiErrorSchema`: `{ error: { message: string, status: number, issues?: { path: (string | number)[], message: string }[] } }`.
   Every non-2xx response the server produces conforms to it.
5. Export the inferred types (`User`, `CreateUserInput`, `UpdateUserInput`,
   `ApiError`, …) — types are derived from schemas, never written twice.

### Server (`src/server.ts`)

6. `createRepo(): UserRepo` — in-memory store. `createServer(repo: UserRepo)` returns
   an Express app (JSON body parsing enabled).
7. `POST /users` — validates the body with `CreateUserInputSchema`; `400` with the zod
   issues mapped into the `ApiError` shape on failure; `201` with the created `User`
   (server assigns a UUID) on success.
8. `GET /users/:id` — `200` with the `User`, or a typed `404` `ApiError`.
9. `GET /users?role=` — lists users, optionally filtered by role; an invalid `role`
   value is a `400`.
10. `PATCH /users/:id` — validates with `UpdateUserInputSchema` (`400` on empty body,
    unknown keys, or invalid values); `404` for unknown ids; `200` with the updated
    `User`.
11. `GET /users/:id/legacy` — returns the stored user **with the `email` field
    removed**, bypassing response validation. Document it as simulating a drifted
    server. (`404` `ApiError` for unknown ids.)
12. All success responses are serialized through the contract schemas — the server
    cannot accidentally return an off-contract body on a normal route.

### Client (`src/client.ts`)

13. `createClient({ baseUrl, fetchImpl = fetch })` with methods `createUser(input)`,
    `getUser(id)`, `listUsers(filter?)`, `updateUser(id, patch)`, and
    `getUserLegacy(id)` — each returning `Promise<Result<T>>` where

    ```ts
    type Result<T> =
      | { ok: true; data: T }
      | { ok: false; status: number; error: string; issues?: ResultIssue[] }
    ```

14. **The client never throws.** HTTP errors become `{ ok: false, status }` with the
    server's `ApiError` message and issues when the body parses as one, or a generic
    message otherwise. Network / DNS / connection failures become **`status: 0`**.
15. **Every response body is validated** against the contract schema for that method.
    A `200` whose body does not conform returns
    **`{ ok: false, status: -1, error: 'contract violation: …' }`** — `-1` is the
    documented sentinel for "the server answered, but off-contract" (exported as
    `CONTRACT_VIOLATION_STATUS`; `NETWORK_ERROR_STATUS` is `0`).
16. Fully typed from the contract: no `any`, no unvalidated casts of response bodies;
    `createUser` accepts the schema's *input* type (so `role` is optional).
17. Path parameters are URL-encoded (`getUser('a/b')` must not change which route is
    hit) and query strings are built safely (no hand-concatenated `?role=` strings).

## Edge cases you must handle

- `createUser` with invalid email + empty name → the client surfaces `status: 400`
  **and** the zod issues (with paths) through the `Result`
- `PATCH` with `{}` → `400` (at-least-one-key is enforced by the schema, invisible to
  the type system)
- `PATCH` with an unknown key → `400` (strict schema)
- `getUserLegacy` of an existing user → `status: -1`, error mentions the violation
- `getUser(id + '/legacy')` → `404`, **not** `-1` — proves path encoding (an unencoded
  client would hit the legacy route and report a contract violation instead)
- Request to a server that is not listening → `status: 0`, no throw
- `role` defaulting: `createUser` without `role` yields a `member`
- Unknown id on `GET` and `PATCH` → typed `404` through the `Result`

## Constraints

- Only the provided deps: `express` 5, `zod` v3, built-in `fetch`. No other libraries.
- Strict TypeScript (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`): all
  three files — stubs and solution — must typecheck with no `any` / `@ts-ignore`.
- No shape may be declared twice: server and client import from `contract.ts`.
- Tests boot the real server on an ephemeral port (`app.listen(0)`) and use real
  `fetch` — no mocking. Your server must close cleanly (no dangling handles).

## Example

```ts
const repo = createRepo()
const server = createServer(repo).listen(0)
const client = createClient({ baseUrl: `http://127.0.0.1:${port(server)}` })

const created = await client.createUser({ email: 'ada@example.com', name: 'Ada' })
if (!created.ok) throw new Error(created.error)
created.data.role // 'member' — defaulted by the contract

const drifted = await client.getUserLegacy(created.data.id)
// { ok: false, status: -1, error: "contract violation: email: Required" }
```

## What a senior answer looks like

- The contract module is the only place a shape is written; server and client both
  *derive* (z.infer / z.input) — and the `role` default shows why input and output
  types are different things
- The server maps zod issues into its own stable `ApiError` wire shape instead of
  leaking zod's internal error format to clients
- The client has one `request()` core: fetch → classify (network / HTTP error /
  contract violation / ok) → validated `Result`; the five methods are one-liners
- Failure channels are *distinguishable by the caller*: HTTP status vs `0` vs `-1`
  are documented, exported constants — not stringly-typed guesswork
- `encodeURIComponent` on every path param and `URLSearchParams` for queries —
  injection-by-id is treated as the routing bug it is
- Response validation is understood as the runtime counterpart of the static types:
  the legacy-route test is the proof that the client catches drift instead of
  propagating `undefined`

## Run

- `pnpm vitest run packages/07-capstones/exercises/senior/02-typed-api-client` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/07-capstones/exercises/senior/02-typed-api-client` verifies the reference.
