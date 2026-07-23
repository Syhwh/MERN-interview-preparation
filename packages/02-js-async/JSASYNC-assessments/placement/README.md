# Placement — js-async

**Difficulty**: Placement · **Time box**: 45 min · **Topics**: promise chaining, sequential vs parallel execution, async/await error handling

## Statement

Before starting the js-async mid tier, place yourself. This is a **closed-book,
time-boxed** check: six small functions in `src/index.js`, grouped into three
capability threads. Each thread is graded independently — there is no single
pass/fail. The result tells you, per thread, whether to start the mid tier
directly or shore up first.

Implement all six functions in plain modern JavaScript (ESM), no external
libraries. Full contracts are in the JSDoc on each stub.

## The three threads

### 1. promise-chaining — `getUserBadge`, `sequenceSteps`

Transform a promise-returning API's result through chained steps: return the
chain (not just create it), thread each step's result into the next, and let a
rejection anywhere surface at one `catch` at the call site — unchanged.

**Verdict meaning**: green here means you won't lose errors or values to
un-returned promises inside `.then` callbacks.

### 2. sequential-vs-parallel — `runSequential`, `runConcurrent`

Run N task factories one-at-a-time (order and timing: total = sum of durations)
vs all-at-once via `Promise.all` (total = max duration, results still in input
order). The tests measure the timing shape under fake timers — serializing the
parallel case or parallelizing the sequential case fails.

**Verdict meaning**: green here means you control *when* work starts, not just
whether it finishes.

### 3. await-error-handling — `attempt`, `withCleanup`

`try/catch` around `await`: catch a synchronous throw AND a rejected promise
(and tell them apart), run a cleanup path on both success and failure, and
propagate the original error — never swallowed, never replaced with `undefined`.

**Verdict meaning**: green here means your error paths are as deliberate as
your happy paths.

## Rules (closed book)

- 45 minutes, one sitting. No docs, no search, no AI assistance.
- Work only in `src/index.js`. Do not edit the tests.
- Run the visible suite as often as you like; when time is up, stop.

## Held-out suite

A second, evaluator-owned test file exists and does **not** run by default. It
probes the same three threads with harder variants in these categories:
**rejection propagation under chaining**, **timing shape under fake timers**,
and **cleanup on failure paths**. Passing the visible suite by shaping code to
its specifics will not survive it.

## Your verdict, per thread

Read your result thread by thread — never as one overall score:

- **promise-chaining** confident (visible + held-out green) → start js-async mid at 01.
  Shaky → do the pre-mid async set for promise chaining first, then retake.
- **sequential-vs-parallel** confident → start js-async mid at 01 (you'll meet this
  again at mid 03). Shaky → do the pre-mid async set for sequencing/parallelism first.
- **await-error-handling** confident → start js-async mid at 01. Shaky → do the
  pre-mid async set for async error handling first.

Any single shaky thread only sends you to remediation **for that thread** — the
other verdicts stand.

## Run

- `pnpm vitest run packages/02-js-async/JSASYNC-assessments/placement` — visible suite
- `pnpm test:held-out` — evaluator runs the held-out suite (includes this placement)

## Re-placement

After remediation, retake the assessment for the shaky thread(s) only. The
held-out probes rotate between takes — a retake is measured against fresh
variants, so memorized specifics from a previous run don't count.
