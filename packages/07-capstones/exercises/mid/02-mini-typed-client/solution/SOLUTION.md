# Solution notes — Mini Typed Client

## Approach

Three modules with a strict dependency direction:

```
        ┌────────────► contract.ts ◄────────────┐
        │        (schemas + inferred types)     │
   server.ts                                 client.ts
   validates REQUESTS                    validates RESPONSES
   against the contract                  against the contract
```

**`contract.ts` owns both the runtime validation and the static types.** Each schema is
written once; every `Note` / `CreateNoteInput` / `ApiError` type is `z.infer` of it. That
is the single-source-of-truth property: a field change is one edit, and both sides fail —
the server at request validation, the client at response validation, both at compile
time — instead of drifting silently.

**`server.ts` treats the contract as its request firewall.** `POST /notes` parses with
`safeParse`; failures go through one `sendError()` helper that maps zod's issues into the
stable `ApiError` wire shape, so clients get a minimal `{path, message}` list rather than
zod's internal format. Success bodies are serialized through `NoteSchema.parse(...)`, so a
normal route structurally cannot return an off-contract body. The repo is an injected
interface, so routes are storage-agnostic and every test boot gets a fresh store.

**`client.ts` has one core, `request()`,** that classifies every outcome into a
`Result<T>`: network failure (`status: 0`), HTTP error (the server's `ApiError` message
and issues when the body parses as one, generic otherwise), contract violation
(`status: -1` — a 2xx whose body fails the schema), or validated success. The four public
methods are one-liners. Validating *responses* is the point of the exercise: the drift
test stands up a server that returns a note without `createdAt`, and the client reports
`status: -1` naming the missing field instead of handing back a half-built object.

## Key decisions & tradeoffs

- **`Result<T>` instead of throwing.** A `404` and a validation `400` are expected
  outcomes, not exceptions; a union forces every caller to check `ok` before touching
  `data` — exactly the discipline exceptions let you skip. The cost is ergonomics (no
  `try/catch` composition); at scale you'd add combinators (`map`, `unwrapOr`).
- **Sentinel statuses `0` and `-1` as exported constants.** "Never reached a server",
  "server said no", and "server lied" need different handling (retry, show the message,
  page the owning team). Encoding them in `status` keeps the union flat; the constants
  keep callers off magic numbers. If the union grew, a `kind` discriminant would read
  better.
- **`DELETE` returns `204`; the client validates it with `z.void()`.** A 204 has no body,
  so `response.json()` rejects and the `.catch(() => undefined)` yields `undefined`, which
  `z.void()` accepts — no special-case branch in the core, and `deleteNote` still returns
  a proper `Result<void>`.
- **Success bodies are re-serialized through `NoteSchema.parse` on the server.** It costs
  a second parse but makes off-contract responses structurally impossible on the normal
  routes — the server can't be the thing that drifts.
- **`encodeURIComponent` on every path param.** An id is untrusted input to a URL;
  interpolating it raw is a routing/injection bug waiting for the id that contains a `/`.

## Complexity

Runtime cost is dominated by zod parsing: O(size of body) per request on the server and
per response on the client — successful payloads are validated twice (once each side).
For this API that is noise. Everything else — the `Map` repo, URL building — is O(1) /
O(n notes). The exercise's budget is spent on the contract topology, not algorithms.

## What interviewers probe next

- *"Why validate responses at all — the server already validated the request?"* — Because
  the client and server are separately deployed and version independently. The server you
  test against and the server in production three weeks later are not guaranteed to agree;
  response validation is the client refusing to build a `Note` it can't prove is one. The
  drift test is that guarantee, executable.
- *"How do you stop the two sides drifting in the first place?"* — Publish `contract.ts`
  as a versioned package (or generate it from OpenAPI), evolve additively, and run the
  published client against the current server in CI — which is what this test suite is.
- *"Response validation on every call is wasteful — where's the dial?"* — Validate always
  in dev/staging, sample (say 1%) in production with violations reported to telemetry, keep
  100% for security-sensitive reads. The `Result` shape doesn't change, only the sampling.
- *"What changes in a browser?"* — CORS/preflight on the server, `credentials` for auth,
  and `fetchImpl` injection stops being a test seam and becomes where interceptors (auth
  refresh, tracing) live.
