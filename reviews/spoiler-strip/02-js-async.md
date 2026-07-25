# Spoiler strip — packages/02-js-async

Job 1: remove solution-revealing prose from exercise READMEs. Scope: the 23 READMEs
under `packages/02-js-async/exercises/` (mid/01–15, senior/01–08). No src/, test/,
solution/, or SOLUTION.md files touched.

Totals (working tree, `git diff --stat`): 22 files changed, 35 insertions, 459
deletions. mid/15's strip landed separately inside commit `212ade2` ("Job 4b")
— its README lost 22 lines / gained 1 there, so the whole-package total is
**23 files, ~481 deletions / ~36 insertions, net ≈ −445 lines**.

This pass was interrupted after mid/01–15 and senior/01; those were verified on
disk and finished (two arbiter fixes restored, one leftover removed — flagged
below), then senior/02–08 were stripped fresh.

## Per-file changes

### mid/01-promisify (−18)
- Deleted "What a strong answer looks like" (function-not-arrow `this` tip,
  `fn.call(this, ...args, cb)` recipe, `promisify.custom` name-drop).
- Deleted redundant edges whose contracts live in Requirements (error-first firing,
  falsy-error success, extra-callback-args ignored, fresh-promise-per-call,
  `promisifyAll` frozen-source behavior).

### mid/02-fetch-with-timeout (−15/+2)
- Deleted "What a strong answer looks like" (`Promise.race` recipe, clear-timer-in-
  `finally`, `TimeoutError` subclass tip, `AbortSignal` name-drop).
- Deleted the "Use `Promise.race`" constraint (named recipe) and the "`??`, not `||`"
  technique tail; kept the empty-string-message contract pin.
- Kept: "no busy-wait" (genuine constraint).

### mid/03-series-vs-parallel (−19/+1)
- Deleted "What a strong answer looks like" (`for…of`+`await` vs `Promise.all`
  mapping, `allSettled` pointer).
- Deleted edges restating Requirements (order preservation, fail-fast semantics,
  no-mutation) and the factories-explain-why sentence ("that is what makes 'don't
  start the next one yet' possible" — technique rationale).

### mid/04-poll-until (−20/+2)
- Deleted "What a strong answer looks like" (chained-`setTimeout` recipe, single
  deadline timer, `settled`-flag race guard).
- Deleted `vi.getTimerCount()` edge (explicit delete-list item) and the
  "chain `setTimeout` rather than `setInterval`" recipe.
- KEPT (arbiter): timer-cleanup contract survives as Requirement 5; no-overlap
  survives as the constraint "a slow poll must never overlap the next one" —
  contract without the how.

### mid/05-promise-all-basics (−21/+2)
- Deleted "What a strong answer looks like" (combinator-to-requirement mapping,
  `Object.keys` snapshot tip).
- Deleted edges restating Requirements (empty inputs, input-order buckets,
  any-vs-race explanation, no-mutation) and trimmed the "reach for the built-in
  combinators" constraint to drop the explanatory tail.

### mid/06-simple-task-queue (−23, then +3 restored by this pass)
- Deleted "What a strong answer looks like" (drain-loop-with-`running`-flag recipe,
  captured resolvers, concurrency-N extension).
- Deleted edges/pins restating Requirements or the Example (rejection doesn't stall
  — pinned by the Example's comment; `onIdle` semantics; plain-value tasks).
- RESTORED (arbiter fix, this pass): "a synchronous throw in a task is isolated
  exactly like a rejection" — stated nowhere else in the file; throw-at-`add`-site
  vs rejection is a genuinely unguessable contract. Restored minus the
  `Promise.resolve().then(task)` recipe parenthetical.
- KEPT: queue-reusability / multi-waiter `onIdle` pin (unguessable re-arm contract).

### mid/07-dedupe-inflight (−25/+1)
- Deleted "What a strong answer looks like" (Map-of-inflight recipe, "opposite policy
  from a result cache", identity-guarded clear, memoize contrast).
- Deleted the basic edge list (all restated in Requirements) and the "map hit decided
  by presence, never truthiness" mechanism sentence.
- KEPT: falsy-keys-are-valid, `undefined`-key dedupe, `keyFn` gets all args,
  fresh-promise-identity-after-settle — unguessable contract pins.

### mid/08-batch-loader (−24/+1)
- Deleted "What a strong answer looks like" (microtask-flush recipe, `batch = null`
  re-entrancy trick, length-mismatch policy rationale).
- Deleted edges restated in Requirements (one call per tick, two ticks → two calls,
  index resolution).
- KEPT: falsy-results-resolve-normally and sync-throw-rejects-batch pins; KEPT the
  "batch on a microtask, not `setTimeout`" constraint — it reads recipe-ish but is
  the observable scheduling contract the suite pins (same-tick coalescing).

### mid/09-async-retry-basic (−25)
- Deleted "What a strong answer looks like" (recursive `run` recipe, no-trailing-delay
  tip) and the edge list (all restated in Requirements 1–6).
- Deleted pinned bullets covered by Requirements (sync throw = rejection → Req 5;
  `RangeError` validation → Req 6; reason passed through unchanged).
- Borderline (left deleted): "a resolved falsy value is a success" — guessable from
  "resolves on the first success" (success = fulfillment, unlike poll-until's
  truthiness contract, which that file states explicitly). Arbiter: discovered-test
  deletion, contract still inferable.

### mid/10-throttle-async (−29, then +7 restored by this pass)
- Deleted "What a strong answer looks like" (single-`next()` authority, free-slot-in-
  `finally`, FIFO fairness recipe).
- Deleted edges restated in Requirements (cap never exceeded, queue drains,
  input-order results, `RangeError` validation) including the "track a high-water
  counter" test-technique tail; deleted the NaN/Infinity pin (guessable from
  "positive integer").
- RESTORED (arbiter fix, this pass): re-added a minimal "Defined behavior (pinned)"
  section with "sync value resolves / sync throw becomes a rejection and frees the
  slot" — unguessable (throw-at-call-site vs rejection), previously stated nowhere
  else. Restored minus the normalization recipe.
- KEPT-as-deleted: limiter-reusable-across-waves (guessable from the contract).

### mid/11-debounce-basic (−24/+1)
- Deleted "What a strong answer looks like" (one-timer-handle recipe, args/this
  capture, function-not-arrow tip).
- Deleted the "one live timer — reset it, don't stack timers" constraint tail
  (implementation recipe; "do not busy-wait" kept).
- KEPT: full edge list — exact boundary, leading-fires-sync-and-returns-result,
  no-double-fire on isolated leading call, cancel/flush semantics, `this` binding —
  all unguessable contract pins of the KEEP class ("leading fires immediately,
  trailing collapses").

### mid/12-throttle-basic (−16/+1)
- Deleted "What a strong answer looks like" (window-gate timer recipe,
  trailing-as-next-leading trick, time-vs-concurrency throttle soapbox).
- Deleted the "drive the window from a single timer" constraint tail (recipe;
  "do not busy-wait or poll a clock" kept).
- KEPT: edge list (leading immediate, trailing uses last args at window end,
  `trailing: false`, exact boundary, cancel) — contract pins.

### mid/13-debounce-throttle-basic (−25/+1)
- Deleted "What a strong answer looks like" (timer-is-the-state recipe,
  last-invoke-timestamp technique) and the "throttle *is* debounce with
  `maxWait === wait`" insight name-drop from the closing note.
- KEPT: edge list (burst collapse, timer reset, last-call args/this, boundary,
  leading-sync, one-leading+one-trailing, no phantom trailing, cancel) — pins.

### mid/14-event-emitter-basic (−24/+1)
- Deleted "What a strong answer looks like" (registration-record pattern,
  remove-then-invoke `once`, iterate-a-copy, empty-entry cleanup recipe).
- Trimmed the mid-dispatch edge to drop "(listeners are snapshotted per emit…)" —
  kept the observable behavior, deleted the technique name.
- KEPT: duplicate-registration `off` semantics, idempotent unsubscribe,
  registration order, recursive `once` fires once — unguessable pins.

### mid/15-node-event-emitter (committed separately in `212ade2`, −22/+1)
- Deleted "What a strong answer looks like" (`events.once` bridge recipe including
  the args-as-array unwrap, `setMaxListeners` tip).
- Deleted edges restated in Requirements ('error' convention, waitForComplete
  semantics, progress cadence, off semantics); kept the ≤100% clamp pin.
- Verified only — no changes by this pass.

### senior/01-promise-from-scratch (−31/+3; verified + 1 fix this pass)
- Previous pass deleted "What a senior answer looks like" (three-state machine +
  `queueMicrotask` drain, resolving-lock vs settle-guard distinction, hostile-
  thenable defenses, `.finally`-on-top-of-`.then` recipe) and 11 edge bullets whose
  contracts are pinned verbatim in Requirements 1–10 (settle-once, async delivery,
  nested-thenable unwrap, self-resolution `TypeError`, `.finally` semantics,
  passthrough, first-signal-wins, pending-thenable lock → Req 2's "first
  resolve/reject call wins").
- FIXED (this pass): removed the leftover '("releasing Zalgo")' trap-name from the
  Statement — explicit delete-list item the previous pass missed. Async-delivery
  contract stays fully pinned by Requirement 5.
- KEPT: thenable-getter-throws and `then`-throws edges (unguessable adoption pins),
  sync-`TypeError` executor edge, `.finally` non-function passthrough.

### senior/02-promise-combinators (−23/+4)
- Deleted "What a senior answer looks like" (index-capture-at-subscription,
  pending-countdown-instead-of-length, `.then(resolve, reject)`-handles-losers,
  settled-resolve-is-a-no-op — the four core implementation recipes).
- Deleted the "synchronous value beats timer-delayed promises (microtask before
  macrotask)" edge — derived consequence of first-settled-wins, not new contract.
- Trimmed test-technique tails: "(verify against a timeout sentinel)" from
  `race([])`; "(the `for…of` runs inside the executor)" from the throwing-iterable
  edge; the single-pass-counting rationale from the no-materialize constraint.
- KEPT (arbiter): AggregateError `.errors` in **input order** (explicit KEEP-list
  pin), `race([])` pends forever, same-promise-twice → two slots, throwing iterable
  **rejects** rather than throws, all-sync-still-async — all unguessable pins.

### senior/03-async-pool (−24/+2)
- Deleted "What a senior answer looks like" (shared `launch()` loop, hold-the-
  iterator, `try/catch`→`Promise.resolve` normalization, `iteratorDone && active===0`
  completion, `failed` flag, `Number.isInteger` validation — the entire design).
- Deleted the Statement's anti-pattern catalogue ("bad reinventions process in
  waves… or eagerly map the entire input") — trap naming; the no-waves and laziness
  contracts stay pinned in Requirements 3–4.
- Deleted the "high-water mark" edge (test-technique naming; cap is Req 2) and the
  "worker rejecting on the last item" edge (guessable from fail-fast).
- KEPT (arbiter): "3rd item starts when the FIRST worker finishes (slot reuse, not
  waves)" — 50/50 with Req 3, kept; generator-pulled-exactly-when-slots-free,
  never-mutate-the-iterable, thenable coercion — unguessable pins.

### senior/04-retry-with-backoff (−26/+6)
- Deleted "What a senior answer looks like" (for-loop-over-attempts, symmetric
  `wait(ms, signal)` helper, `super(msg, { cause })`, cap-then-jitter ordering,
  full-jitter-beats-exponential essay).
- Deleted "the tests assert `vi.getTimerCount() === 0`" from Requirement 8
  (explicit delete-list item; "no leaked timers" contract kept) and "(fake-timer
  verified, boundary-exact)" / "(timers stay clean)" edge tails.
- Rewrote the timer-cleanup constraint from the "one setTimeout… must clearTimeout
  and remove its abort listener" recipe into the observable contract: no leaked
  timers or abort listeners on early exit.
- KEPT (arbiter): the maxDelayMs cap example "base 100, factor 10, cap 250 → 100,
  250, 250" (explicit KEEP-list maxWait semantics), `RetryError.cause` = last error,
  abort-before-first-call never invokes `fn`, jitter-0 no-wait, inert-signal
  no-leak — unguessable pins. Also kept Req 4's "injectable so tests are
  deterministic" — it explains the API's shape, 50/50 → keep.

### senior/05-debounce-throttle (−19)
- Deleted "What a senior answer looks like" (`lastCallTime`/`lastInvokeTime`
  derivation, one-re-armed-timer, `fn.apply(lastThis, lastArgs)`, clear-args-after-
  invoke — the lodash-shaped playbook).
- Deleted the Statement's "Hint: throttle is not a second algorithm… you should be
  able to explain the equivalence" paragraph — named recipe.
- KEPT (arbiter, the big one): the "Pinned defined behavior" bullet stating the
  exact throttle ≡ debounce(`maxWaitMs: wait`) invocation-stream equivalence. The
  suite pins it and it is unguessable as a *contract* (that the two streams match
  byte-for-byte); what was deleted is the *hint to build it that way*. Contract
  kept, recipe gone.
- KEPT: entire edge list + pinned section (exact boundary, leading/trailing
  interplay, maxWait mid-burst cadence, cancel-restarts-burst, system-time-jump
  inertness, reentrancy pin, both-edges-false pin) — all KEEP-class pins.

### senior/06-event-emitter (−15)
- Deleted "What a senior answer looks like" (registration records, `records.slice()`
  snapshot, removal-then-invoke `once`, delete-empty-map-entry, 'error'-convention
  rationale) — the only spoiler section in this file; everything else was already
  contract.
- KEPT: full edge list — every bullet pins snapshot semantics, the once-at-most-once
  carve-out, 'error' throw convention, empty-entry cleanup in `eventNames()`,
  mid-emit `removeAllListeners` — precisely specified, none guessable, none naming
  techniques.

### senior/07-middleware-compose (−23/+4)
- Deleted "What a senior answer looks like" (recursive `dispatch(i)` with
  `() => dispatch(i+1)`, per-invocation `lastIndex` guard placement — "the senior
  tell" — and the `Promise.resolve/reject` normalization one-liner: the complete
  koa-compose implementation in prose).
- Rewrote the `finalNext` edge to drop the design framing ("is just 'the middleware
  past the end'") while keeping the unguessable behavior pins (its `next()` resolves
  once to `undefined`; second call trips the double-`next` guard).
- Trimmed "(defensive copy)" from the input-mutation constraint (technique name;
  the observable contract sentence kept).
- KEPT (arbiter): the Statement's Koa/koa-compose naming — 50/50; the constraint
  already says "this *is* koa-compose — don't import it", so the name is scope
  framing, not a new leak. Kept the exact double-`next` rejection message and the
  concurrent-invocation isolation edges — unguessable pins.

### senior/08-async-generators (−30/+5)
- Deleted "What a senior answer looks like" (`while(true)`+`yield*` paginate shape,
  `for await` gives `return()` forwarding "for free", `iterator.return?.()` in
  `finally`, merge's Map-of-inflight `Promise.race` pattern,
  `Symbol.asyncIterator ?? Symbol.iterator` normalization — the whole toolkit).
- Deleted Requirement 6's parenthetical ("`for await` calls `return()` on `break` —
  your generators inherit this, but `merge` must forward it manually") —
  implementation guidance; the propagation contract stays in the main sentence.
- Trimmed test-technique tails: "(assert via a fetch-call log)", "(deferred-
  controlled sources prove it)", "(assert cleanup ran)"; deleted the
  "No `await source[i]` in a blocking loop" anti-pattern naming from the
  concurrency constraint (the concurrent-merge contract sentence kept).
- KEPT (arbiter): empty-page-with-cursor continues (unguessable), cleanup-then-
  reject ordering on merge error, `takeAsync(…, 0)` still calls `return()`,
  observable laziness of page 2 — contract pins.

## Ambiguous keeps (summary)

1. senior/05 throttle≡debounce equivalence pin — kept as tested contract after
   deleting the Statement hint that recipe'd it.
2. senior/07 Koa/koa-compose naming in the Statement — kept; the constraint names it
   anyway and it scopes the exercise rather than solving it.
3. senior/04 maxDelayMs worked example and "jitter injectable for determinism" —
   kept; explicit KEEP-list maxWait semantics / API-shape rationale.
4. senior/03 "slot reuse, not waves" edge — 50/50 duplicate of Req 3, kept.
5. mid/08 "batch on a microtask, not setTimeout" — reads like a recipe but is the
   observable same-tick coalescing contract; kept.

## Fixes applied to the interrupted pass's work

- senior/01: removed leftover '"releasing Zalgo"' trap-name (delete-list item).
- mid/06, mid/10: restored the sync-throw-becomes-rejection pins the previous pass
  over-deleted (unguessable contracts, stated nowhere else in those files),
  stripped of their normalization-recipe parentheticals.
