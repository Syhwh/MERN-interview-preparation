# Spoiler strip — packages/04-node-express

Job 1: remove solution-revealing prose from exercise READMEs. Scope: the 10 READMEs
under `packages/04-node-express/exercises/` (mid/01–05, senior/01–05). No src/, test/,
solution/, or SOLUTION.md files touched. Net: 170 lines deleted, 21 inserted
(rewrites that preserve contract while dropping technique).

## Per-file changes

### mid/01-basic-router (−12)
- Deleted "What a strong answer looks like" (status-code rationale, validation-helper
  factoring, idempotent-DELETE reasoning, closure-encapsulation tip).
- Kept everything else: all edge cases are contract pins (400/404/204 semantics,
  `qty` default, error envelope).

### mid/02-error-handling (−13)
- Deleted "What a strong answer looks like" — this one contained the biggest recipe in
  the mid tier: `asyncHandler` built on `Promise.resolve(fn(...)).catch(next)`, plus the
  `res.headersSent` guard explanation.
- KEPT (ambiguous): Requirement 3's "if headers were already sent, delegate to
  `next(err)`" bullet. It names a mechanism, but it is a specified, testable behavior of
  `errorHandler` — deleting it would make that contract unguessable. Arbiter: keep.
- KEPT: the Express-5-note explaining why `asyncHandler` is still required — it pins an
  exported deliverable, not a technique.

### mid/03-query-and-pagination (−12)
- Deleted "What a strong answer looks like" (`parsePage`/`parseLimit`/`parseSort` helper
  naming, sort-field allow-list technique, filter-before-paginate restated).
- LEFT INTACT per instructions: the "Handling invalid query values — documented
  decision" coerce-vs-400 paragraph (reserved for the later learner-owned-decision job).

### mid/04-request-logger (−15/+4 net −11... see stat: 19 changed)
- Deleted "What a strong answer looks like" (monotonic-clock recipe
  `process.hrtime`/`performance.now` vs `Date.now`, logger-interface tip, ordering tip).
- Requirement 1: dropped "(the response `'finish'` event)" — kept the contract "after
  the response finishes".
- Constraint rewritten: "Capture the final status via the response lifecycle
  (`res.on('finish', …)`)…" → "The logged `statusCode` must be the response's real
  final status, not a value read before the handler ran." Same constraint, no recipe.

### mid/05-env-config (−14)
- Deleted "What a strong answer looks like" (collect-then-throw restated, message-format
  tips, coercion-precision tips). All of it duplicated already-pinned requirements, so
  nothing needed rescuing.

### senior/01-streams-pipeline (−41/+~11)
- Deleted "What a senior answer looks like" — the largest giveaway in the package:
  `StringDecoder`/`TextDecoder` recipe, flush-the-decoder-in-`_flush`, remainder +
  `indexOf` scanning, `callback(error)` idiom, `stream.compose`/`pipeline` over `.pipe()`,
  `Readable.from` over a generator, objectMode highWaterMark trivia, the `push(null)`
  trap called out by name.
- Statement: removed "Naïve `chunk.toString()` concatenation corrupts exactly that case"
  (anti-pattern naming) and "using `stream.pipeline`/`stream.compose`" (recipe) — the
  behavioral contract (errors propagate; early exit tears down the source) kept in prose
  and still pinned by Requirement 8.
- Requirement 2: dropped "Decode with a stateful decoder (`string_decoder`); never
  `toString()` a partial buffer" → replaced with the observable contract ("every parsed
  string must still come out intact"; the mid-chunk multi-byte split stays pinned).
- Requirement 7: dropped the `push(null)`-means-EOF mechanism; kept the contract and a
  neutral rationale ("a `null` row is unrepresentable in an objectMode stream").
- Edge list: "(down to 1-byte chunks)" removed — test-torture detail, not contract.
- Constraint: allowed-deps line generalized to "Node built-ins only" (previously named
  `node:string_decoder`, which was the answer key to Requirement 2).
- KEPT: "no unbounded buffering / per-chunk work proportional to the chunk" (genuine
  constraints), the error-message format pin `Invalid JSON on line <n>: <snippet>` and
  the 40-char truncation rule (wire contract).

### senior/02-auth-middleware (−28/+~8)
- Deleted "What a senior answer looks like" (sig-before-parse reasoning, timingSafeEqual
  length-precondition handling, WeakMap/`res.locals` accessor options, headersSent).
- Requirement 2: removed "compared with `crypto.timingSafeEqual`" and "(which makes
  `timingSafeEqual` throw)" trap explanation; the contract survives as "a signature of
  the wrong length is reported as `'bad-signature'`, never a thrown exception".
- Requirement 2: deleted "Check order matters: verify the signature before trusting the
  payload bytes" — design guidance; the observable precedence is still pinned by the
  edge cases ("tampered payload → bad-signature", "valid signature over a non-object
  payload → malformed").
- Constraint: deleted the explicit hint "(hint: a module-level
  `WeakMap<Request, AuthPayload>` works well)".
- Constraint rewritten: "must be constant-time (`crypto.timingSafeEqual`)" → "must be
  constant-time" — the requirement is genuine, the API name was the spoiler.
- Edge list: "(no `timingSafeEqual` length exception)" → "never a thrown exception".
- KEPT (ambiguous): the Topics line still says "timing-safe comparison" — it mirrors the
  kept constraint, so it pins the requirement rather than the API call. Also kept the
  token wire format, `exp`-in-milliseconds pin, 401/403 envelopes, `WWW-Authenticate`.

### senior/03-rest-crud (−18/+~2) — EXCEPTION FILE
- Deleted only "What a senior answer looks like" (shared-zod-schema derivation,
  `z.coerce.number()` tip, error-funnel recap) plus one giveaway: constraint "Don't
  serialize errors with zod's default `.format()`" reworded to pin the `{ path, message }`
  shape without naming the API to avoid.
- LEFT INTACT: the cursor-vs-offset discussion ("offset pagination breaks under
  concurrent writes", stale-cursor → 400 failure mode, deterministic tie-breaker
  requirement) — reserved for the learner-owned-decision job.

### senior/04-rate-limiter (−18/+~2) — EXCEPTION FILE
- Deleted only "What a senior answer looks like" (timestamp-log-vs-counter recap, lazy
  prune technique, Redis `ZADD`/Lua details, header recap, memory-tradeoff analysis)
  plus one giveaway: Requirement 7's Redis parenthetical
  "(sorted-set `ZADD`/`ZREMRANGEBYSCORE`/`ZCARD`)".
- LEFT INTACT: the fixed-window boundary-burst argument in the Statement and the
  "sliding-window log, not fixed buckets, not token bucket" constraint — that is the
  sliding-log-vs-counter decision material reserved for the later job.

### senior/05-graceful-shutdown (−16)
- Deleted "What a senior answer looks like" (decrement on `finish`/`close` not just
  `finish`, grace-cap-as-race + timer cleanup, destroy-idle-keep-alive-sockets recipe,
  memoized-promise idempotency technique).
- KEPT (ambiguous): the real-timers-not-fake-timers constraint with its deadlock
  rationale — it is a pinned, deliberate test-environment decision the README says the
  code must document, not a solution technique. Also kept "keep-alive sockets must be
  handled so the drain can reach zero" — without it, Requirement 7 ("suite must exit on
  its own") becomes an unguessable trap rather than an undiscovered test.

## Arbiter calls (keeps that could be challenged)

1. mid/02 `headersSent` delegation requirement — kept: specified behavior, contract.
2. senior/05 keep-alive constraint + real-timers rationale — kept: environment pins.
3. senior/02 Topics "timing-safe comparison" + constant-time constraint — kept the
   property, stripped the API name.
4. senior/01 `Invalid JSON on line <n>: <snippet>` format + 40-char truncation — kept:
   wire-format contract, even though it strongly shapes the implementation.

## Totals

10 READMEs edited, 170 lines deleted / 21 inserted (net −149).
