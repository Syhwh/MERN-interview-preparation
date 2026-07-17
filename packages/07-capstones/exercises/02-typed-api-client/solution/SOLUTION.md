# Solution notes — Typed API Client

## Approach

The architecture is the answer: three modules with a strict dependency direction.

```
        ┌────────────► contract.ts ◄────────────┐
        │        (schemas + inferred types)     │
   server.ts                                 client.ts
   validates REQUESTS                    validates RESPONSES
   against the contract                  against the contract
```

**`contract.ts` owns both the runtime validation and the static types.** Each schema
is written once; every type is `z.infer` / `z.input` of it. That's the single-source-
of-truth property: a contract change is one edit, and both sides fail — the server at
request validation, the client at response validation, and both at *compile time* —
instead of drifting silently. The `role` default is the detail that proves why input
and output are different types: `CreateUserInput` (`z.input`) has `role?`, while the
parsed value (`z.output`) always has one. Hand-written types get this wrong constantly;
inferred types can't.

**`server.ts` treats the contract as its request firewall.** All three mutations parse
with `safeParse`, and every failure leaves through one `sendError()` helper that maps
zod's issues into the stable `ApiError` wire shape — clients get a versioned, minimal
`{path, message}` list, not zod's internal error format. Success bodies are serialized
through `UserSchema.parse(...)`, so a normal route structurally *cannot* return an
off-contract body. The legacy route bypasses that serialization on purpose: it is the
simulated drifted server the client test needs. The repo is an interface
(`createServer(repo)`) so the routes are storage-agnostic and each test boot gets a
fresh store.

**`client.ts` has one core, `request()`,** that classifies every outcome into a
`Result<T>`: network failure (`status: 0`), HTTP error (server's `ApiError` message
and issues when the body parses as one, generic otherwise), contract violation
(`status: -1` — a 2xx whose body fails the schema), or validated success. The five
public methods are one-liners. Validating *responses* is the point of the exercise: a
typed client that casts `await res.json()` to `User` is `any` wearing a type
annotation — the legacy-route test is the executable proof that this client catches
drift at the boundary instead of propagating `undefined` into business logic.

## Key decisions & tradeoffs

- **`Result<T>` instead of throwing.** HTTP 404s and validation 400s are expected
  outcomes, not exceptions; a union forces every caller to look at `ok` before
  touching `data`, which is exactly the discipline exceptions let you skip. The cost
  is ergonomics (no `try/catch` composition); at scale you'd add combinators
  (`map`, `unwrapOr`) or adopt a Result library.
- **Sentinel statuses `0` and `-1` as exported constants.** The three failure
  channels — "never reached a server", "server said no", "server lied" — need
  different handling (retry, show message, page the owning team). Encoding them in
  `status` keeps the union small; the constants keep callers away from magic numbers.
  The alternative — a `kind: 'network' | 'http' | 'contract'` discriminant — is more
  self-describing and the right call if the union grows.
- **`encodeURIComponent` on every path param.** The test makes this concrete: an
  id containing `/` must yield a 404, not silently reroute to `/users/:id/legacy`.
  Path interpolation without encoding is an injection bug, found here by a test
  instead of an incident.
- **Rebuilding the PATCH object key-by-key** rather than spreading the zod partial:
  under `exactOptionalPropertyTypes`, `{ email?: string | undefined }` is not
  assignable to `Partial<User>`, and the compiler error is pointing at a real hazard
  — spreading a present-but-`undefined` key would blank a stored field.
- **Error responses are built through one helper.** `ApiError` conformance is a
  property of the code's shape (every error path calls `sendError`), not of
  reviewer vigilance. Even the JSON-parse failure and unknown-route fallbacks stay
  on-contract.

## Complexity

Runtime cost is dominated by zod parsing: O(size of body) per request on the server
and per response on the client — double validation of every successful payload. For
this API it is noise; for a hot path with megabyte bodies you would sample-validate
or validate only at trust boundaries. Everything else (Map repo, URL building) is
O(1) / O(n users) and uninteresting — by design: the exercise's complexity budget is
spent on the contract topology, not on algorithms.

## What interviewers probe next

- *"What changes when this client moves to a browser?"* — CORS headers on the server
  (preflight for `PATCH` + `content-type: application/json`); zod ships to the bundle
  (~13kB gzipped — fine, but you'd tree-shake or codegen a lighter validator if it
  isn't); cookies/auth need `credentials` policy; and `fetchImpl` injection stops
  being a test convenience and becomes the seam for interceptors (auth refresh,
  telemetry).
- *"How do you stop server and client versions drifting in the first place?"* —
  Publish `contract.ts` as a versioned package (or generate it from OpenAPI as the
  neutral source); additive-only evolution rules (`.passthrough()`-style tolerant
  readers for new fields); contract tests in the server's CI that run the *published*
  client against the current server — which is literally what this exercise's test
  suite is.
- *"Response validation on every call is wasteful — where's the dial?"* — Validate
  always in dev/staging, sample (e.g. 1%) in production with violations reported to
  telemetry, and keep 100% validation for security-sensitive reads. The `Result`
  shape doesn't change, only the probability of catching drift.
- *"Why does the client re-validate error bodies too?"* — Because `catch`-path code
  is the least-tested code in most apps; a malformed error body crashing the error
  handler is a classic incident-inside-an-incident. `safeParse` + generic fallback
  makes the error path total.
