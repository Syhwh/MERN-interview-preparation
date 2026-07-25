# The Path — mid → senior, by capability thread

This is the route you actually walk. The package/tier folders are storage; this file is
order. Nothing here is deleted from the curriculum — every exercise still exists, and
repetition is deliberate. What this file does is decide **where to start**, **what order**
concepts build in, and what is **required** versus a **rep** you do only when a shape
hasn't clicked yet.

Progress is the unit, not calendar. There are no days or time estimates. Go as fast as the
tests and the decisions let you.

## How to read this

- **Threads** cross packages. A concept is *introduced*, *revisited under new constraints*,
  then *decided about*. Follow a thread top-to-bottom before worrying about the next.
- **required** — do this one; it carries signal nothing else does.
- **rep** — same shape as a required exercise, one notch easier or redundant. Do it if the
  pattern isn't automatic yet; skip it if it is. Reps build fluency so Phase 2's attention
  is free for the hard part.
- Each rung names its **delta** — the one new thing it adds over the previous rung.
- Paths are `pkg/tier/slug`. `01/m/09` = `packages/01-js-core/exercises/mid/09-…`.

---

## Step 0 — Placement (do this first)

Don't assume you start at `mid/01`. Take the three placement assessments and get a
**per-thread** verdict — you may be mid-ready on language semantics and pre-mid on async,
and one gate would hide exactly that.

- `packages/01-js-core/JSCORE-assessments/placement` — value/reference, array methods,
  closures, `this` in callbacks
- `packages/02-js-async/JSASYNC-assessments/placement` — promise chaining, sequential vs
  parallel, `await` error handling
- `packages/03-typescript/TS-assessments/placement` — read/fix a compiler error, annotate
  JS, narrow a union

Run one with `pnpm assess <pkg> placement` (e.g. `pnpm assess js-core placement`) or
`pnpm vitest run <placement-path>`; held-out probes run via `pnpm test:held-out`. The
assessment README tells you, per thread: **confident → start that thread at mid/01** /
**shaky → do the junior exercises for that thread first**. There is no single pass/fail.

### Step 0.5 — Junior (only the threads placement flagged)

If a thread came out shaky, the placement README points you at concrete **junior**
exercises (`packages/<pkg>/exercises/junior/`, indexed in [`JUNIOR.md`](./JUNIOR.md)) — the
pre-mid tier of language semantics: value/reference, scope, promise sequencing, typing
existing code. Do *only* the threads you were shaky on; a junior exercise names its mid
successor, so you know exactly where to rejoin.

After a junior thread is green, **re-place** that thread (the evaluator rotates the held-out
probes). This loop is the whole point of placement: enter each thread at the rung that's
actually hard for you, and don't grind exercises you've already outgrown.

---

## Phase 1 — Fluency (the mid tiers)

Goal: the patterns become automatic. Required output is green tests — nothing written.
Order below is by prerequisite, not folder number. Two folder-order bugs are fixed here:
do `01/m/07-number-and-math`'s successor `03/m/18-generic-constraints` *before* the
decorators, and do `06/m/07-derived-state` *before* `06/m/03-list-crud` (03 already assumes
you can derive the visible list).

### Thread A — Language semantics & data structures (`01-js-core` mid)

The spine of everything. Work `01/m/01` … `01/m/23` roughly in order. The **recursion
cluster `24`–`28` is reps**: `10-recursion-basics` already teaches base cases, cycles,
stack-safety and memoized recursion at higher rigor. Do `24`–`28` only if recursion is
still shaky; otherwise skip to Thread B. Within the tier, `09-functional-helpers`,
`15-weakmap-weakset`, `20-lru-cache`, `21-memoize-basic` are also the first rungs of the
**Caching** thread (below) — you'll return to them.

After finishing a cluster, take the matching assessment in
`packages/01-js-core/JSCORE-assessments/mid/` (`01-02-03`, `04-closures`,
`05-currying-partial`, `09-10-functional-recursion`).

### Thread B — Async, from using to timing (`02-js-async` mid)

`01-promisify` → `02-fetch-with-timeout` → `03-series-vs-parallel` *(rep — three
one-liners; skip if placement was confident)* → `04-poll-until` → `05-promise-all-basics`
→ `06-simple-task-queue` → `07-dedupe-inflight` → `08-batch-loader` → `09-async-retry-basic`
→ `10-throttle-async` (a concurrency limiter, **not** a throttle — the name misleads).

Timing: `11-debounce-basic` and `12-throttle-basic` are **required** (they anchor the
debounce-vs-throttle decision in Phase 2); `13-debounce-throttle-basic` is a **rep** (a
strict subset of 11+12 — skip unless you want the combined drill).

New on-ramps that feed the senior tier — **required**, they remove three Phase-2 cold
starts:
- `16-microtask-ordering` (delta: the two-queue model — microtask vs macrotask, `await`
  scheduling) → feeds `01/s/07-microtask-batcher` and `02/s/01-promise-from-scratch`.
- `17-async-iteration` (delta: `async function*`, `for await`, lazy pull, `.return()`
  cleanup) → feeds `02/s/08-async-generators`.
- `18-callback-composition` (delta: the `next()`/onion continuation-passing shape) → feeds
  `02/s/07-middleware-compose`.

Events: `14-event-emitter-basic` (build one) is **required**; `15-node-event-emitter` (use
Node's) teaches a different, consumer-side skill — do it too.

### Thread C — TypeScript fundamentals (`03-typescript` mid)

`01`–`13` in order (tags are now honest — several are plainly `Mid`, a few `Mid-Senior`).
**Reps within the tier**: `06-unions-and-exhaustiveness` re-teaches `02`'s `assertNever`;
`09-tuples-and-rest`'s `head`/`tail`/`sum` duplicate `01`/`05`. Move
`18-generic-constraints` up to right after `12-generic-classes` — it's prerequisite-level.
Decorators `14`–`16` are genuine TC39 stage-3; `17`-`20` (mixins, constraints, factory,
builder) are the mid-senior top of the tier.

### Thread D — Backend basics (`04-node-express` + `05-mongodb` mid)

Express: `01-basic-router` → `02-error-handling` → `03-query-and-pagination` →
`04-request-logger` → `05-env-config`. New on-ramps — **required**, they feed the two
senior cliffs: `06-buffers-and-streams` (delta: Buffer/encoding/backpressure, a
line-splitting Transform) → feeds `04/s/01-streams-pipeline`; `07-server-lifecycle` (delta:
`http.Server` listen/close, connection tracking, signal handlers) → feeds
`04/s/05-graceful-shutdown`.

Mongo: `01-basic-crud` → `02-query-operators` → `03-simple-aggregation` →
`04-basic-relationships` → `05-indexes-basics`. New on-ramp — **required**:
`06-optimistic-concurrency` (delta: guarded updates + filter-as-guard, the first
concurrent-write code) → feeds `05/s/04-transactions`.

### Thread E — React fundamentals (`06-react` mid)

`01-controlled-forms` → `02-fetch-effect` → `07-derived-state` *(moved up)* →
`03-list-crud` → `04-custom-hooks-basics` → `05-context-basics` → `06-use-reducer-basics`
→ `08-conditional-lists` → `09-portal-and-modal` → `10-component-composition`. New
on-ramps — **required**, they feed React senior cliffs: `11-suspense-basics` (delta:
suspend/resolve/error render flows, the `use()` mental model) → feeds
`06/s/05-use-suspense`; `12-actions-basics` (delta: `useActionState` + `useFormStatus` +
happy-path `useOptimistic`) → feeds `06/s/02-actions-optimistic`.

---

## Phase 2 — Depth (the senior tiers)

Goal: build from scratch, defend edge cases, **and decide**. Every senior exercise now
requires a **`DECISION.md` written before you implement** where one exists — this is the
rep that fixes the curriculum's old blind spot (it never asked you to choose). Required
output per exercise: green tests **and** a defended decision.

Senior tiers are reordered here so a cliff never comes first. Folder numbers are unchanged;
follow *this* order.

### `01-js-core` senior
`01-memoize` (caching thread capstone) → `06-lazy-iterables` → `02-bind-call-apply` →
`03-new-and-prototypes` → `05-deep-clone` → `04-deep-equal` *(DECISION.md: greedy vs
backtracking set matching)* → `09-redux-store` → `10-signals` → `07-microtask-batcher`
*(now ramped by `02/m/16`)* → `08-array-toolkit` *(honestly mid-senior; a capstone of four
mid exercises)*.

### `02-js-async` senior
Start with the model pairing, not the hardest: `04-retry-with-backoff` (from `02/m/09`) →
`02-promise-combinators` (from `02/m/05`) → `03-async-pool` *(DECISION.md: fail-fast vs
collect-all)* → `05-debounce-throttle` *(DECISION.md lives in `02/m/11`+`12`: which tool,
when)* → `06-event-emitter` → `08-async-generators` *(now ramped by `02/m/17`)* →
`07-middleware-compose` *(now ramped by `02/m/18`)* → `01-promise-from-scratch` *(the
hardest — do it last, ramped by `02/m/16`)*.

### `03-typescript` senior
By real difficulty: `04-discriminated-unions` → `01-generic-collections` →
`06-typed-event-emitter` → `07-branded-types` → `02-utility-types` → `05-parse-dont-validate`
→ `03-template-literal-routes` → `08-typed-compose`. These stubs no longer hand you the
type surface — you author it; the `*.test-d.ts` suites grade it. Each README's
"## What must type-check" states the contract.

### `04-node-express` senior
`03-rest-crud` *(DECISION.md: cursor vs offset; deleted-cursor policy)* → `02-auth-middleware`
→ `04-rate-limiter` *(DECISION.md: sliding-log vs counter)* → `01-streams-pipeline` *(ramped
by `04/m/06`)* → `05-graceful-shutdown` *(ramped by `04/m/07`)*.

### `05-mongodb` senior
`01-repository` *(DECISION.md: collation vs shadow field)* → `03-indexes-and-explain`
*(DECISION.md: design the index and justify field order — the answer is no longer printed;
the explain() plan grades it)* → `02-aggregations` → `04-transactions` *(ramped by
`05/m/06`)*.

### `06-react` senior
`01-race-safe-hooks` → `04-render-performance` *(DECISION.md: what to memoize, and the cost
of memoizing everything)* → `03-compound-components` *(DECISION.md: automatic vs manual tab
activation)* → `02-actions-optimistic` *(ramped by `06/m/12`)* → `05-use-suspense` *(ramped
by `06/m/11`)*.

---

## Phase 3 — Transfer (assessments + capstones)

Goal: evidence you apply a principle in a shape you haven't seen. Closed-book, held-out
tests, graded against `ASSESSMENT_RUBRIC.md` by the `assessment-evaluator` agent.

- **Package assessments** — after each senior tier, take its assessment set (the
  `<PKG>-assessments/` tree). These re-open earlier exercises under new constraints (e.g.
  "your memoize, now abort-safe and observable") and include code-review of the repo's own
  shipped defects.
- **Capstones** — `07/senior/01-job-queue` *(DECISION.md: does backoff hold a concurrency
  slot?)*, `07/senior/02-typed-api-client`, and `07/senior/03-resilient-pipeline` — the
  integrative one: a job queue driving a typed client against an in-process service, with
  failure injection, retries, and idempotency. Its spec is underdetermined on purpose —
  you choose the data model, retry strategy, and concurrency policy, write a `DECISION.md`
  first, and invariant tests (not example tests) grade whatever design you pick.

---

## The threads, traced

The exemplar — **Caching** — one concept under five increasing constraints, then applied in
an unfamiliar shape:

> `01/m/09-functional-helpers` (memoize, single-arg) → `01/m/15-weakmap-weakset`
> (object-keyed, no leak) → `01/m/20-lru-cache` (bounded, eviction) →
> `01/m/21-memoize-basic` (+ lazy TTL, custom resolver) → `01/s/01-memoize` (+ promise
> policy, SameValueZero keying, `this`) → *assessment: your memoize, now abort-safe and
> observable*

The others, same idea (introduce → revisit → decide):

- **Async control flow** — `02/m/03-series-vs-parallel` → `02/m/06-simple-task-queue` →
  `02/m/10-throttle-async` → `02/s/03-async-pool` *(decide: fail-fast vs collect)*.
- **Retry/resilience** — `02/m/09-async-retry-basic` → `02/s/04-retry-with-backoff` →
  `05/m/06-optimistic-concurrency` → `05/s/04-transactions` → capstone
  `07/s/03-resilient-pipeline`.
- **Reactivity** — `01/m/22-redux-store-basic` → `01/s/09-redux-store`; and
  `01/m/23-signals-basic` → `01/s/10-signals`.
- **Iteration & laziness** — `01/m/16-iterators-and-symbols` → `01/m/17-generators-basics`
  → `01/s/06-lazy-iterables`; and `02/m/17-async-iteration` → `02/s/08-async-generators`.
- **Error semantics & failure modes** — `04/m/02-error-handling` → `04/s/03-rest-crud`
  *(decide: coerce vs 400, at `04/m/03`)* → `04/s/02-auth-middleware`.
- **Contracts & validation** — `03/m/03-using-utility-types` →
  `03/s/05-parse-dont-validate` → `07/s/02-typed-api-client` →
  `07/s/03-resilient-pipeline`.
- **Query performance** — `05/m/05-indexes-basics` → `05/s/03-indexes-and-explain`
  *(decide: index design)*; and offset (`04/m/03`, `05/m/…`) vs cursor (`04/s/03`) — the
  contrast is the lesson.
- **Render discipline** — `06/m/05-context-basics` → `06/m/07-derived-state` *(decide:
  memo or not)* → `06/s/04-render-performance` *(decide: what to memoize)*.

---

## What "done" looks like

You have not finished when the tests are green. You have finished a senior exercise when
you can point at your `DECISION.md` and defend the choice against the follow-ups in
`solution/SOLUTION.md`'s "What interviewers probe next" — and when a Phase-3 assessment,
closed-book, shows you reach for the right tool in a shape you were never handed.
