# Placement — js-async · Evaluator notes

Closed-book placement before the js-async mid tier. Three capability threads,
graded independently. Emit a **per-thread verdict**, never a single pass/fail.

## What each thread probes

### promise-chaining (`getUserBadge`, `sequenceSteps`)

Whether the learner treats a promise chain as a *value to return*, not a side
effect to fire. Probes: returning the chain to the caller, threading resolved
values step-to-step, adopting plain values into a chain, and propagating a
rejection (Error or not) through the whole chain to a single catch, identity
preserved.

Failing test → misconception map:

- "returned a non-thenable" → creates the chain but doesn't return it; caller
  gets `undefined`.
- "a step received undefined" → `.then` callback does work but doesn't
  `return` the next promise/value; the chain flattens to `undefined`.
- "rejection was swallowed or wrapped" → nested `.then` without returning the
  inner chain, or a `catch` that re-throws a new error / returns normally.
- (held-out) "getTeam must not be called" → both calls fired up front instead
  of chaining the second off the first's result.
- (held-out) "must not be wrapped in a new Error" → `catch (e) { throw new
  Error(e) }` habit; loses the original reason.

### sequential-vs-parallel (`runSequential`, `runConcurrent`)

Whether the learner controls *when* tasks start. All timing is measured under
`vi.useFakeTimers()` as a shape (pending at t=X, settled at t=Y), so the wrong
strategy fails deterministically — 3 × 100ms must settle at 300ms sequentially
and 100ms concurrently.

Failing test → misconception map:

- "y started before x ended" / "resolved at t=100ms — tasks ran in parallel" →
  invoked all factories then awaited (`tasks.map(t => t())` before the loop);
  the sequential guarantee is gone even though results look right.
- "still pending at t=100ms — tasks ran sequentially" → `await` inside the
  loop that builds the parallel results; classic serialized `Promise.all`
  replacement.
- "not all factories were invoked before the first task settled" → lazy
  invocation in the concurrent branch; parallelism never actually started.
- (held-out) "the third factory ran while the second task was still pending" →
  eager factory invocation hidden behind a sequential-looking await loop.

### await-error-handling (`attempt`, `withCleanup`)

Whether error paths are deliberate: a synchronous throw and a rejected promise
are different failure modes that both must be caught (and distinguished), and
cleanup must run on every exit path without masking the original error.

Failing test → misconception map:

- "a synchronous throw escaped" → `fn().catch(...)` only; `fn()` threw before
  a promise ever existed.
- "a rejected promise escaped" (kind "async") → `try { fn() } catch` without
  `await`; the rejection happens after the try block exits.
- "error must be the original instance" → wrapping/stringifying in the catch.
- "cleanup must run on the failure path" / "the task error was swallowed" →
  cleanup in the happy path only, or `catch` that runs cleanup but forgets to
  re-throw (resolves `undefined`).
- (held-out) "cleanup must be awaited, not fire-and-forget" → `finally`
  callback that calls an async cleanup without awaiting; callers observe
  settle before cleanup finished.

## Verdict → start-point mapping

Per thread, "confident" = visible tests green AND held-out variants for that
thread green.

| Thread verdict | Placement |
| --- | --- |
| confident | Start js-async **mid at 01** (no remediation for this thread) |
| shaky on promise-chaining | Pre-mid async set: promise chaining, then retake this thread |
| shaky on sequential-vs-parallel | Pre-mid async set: sequencing/parallelism, then retake this thread |
| shaky on await-error-handling | Pre-mid async set: async error handling, then retake this thread |

Verdicts are independent: two confident + one shaky means start remediation for
the one thread only; do not hold the learner back on the other two.

## Held-out rotation

The held-out file (`test/held-out.test.js`, runs only under `pnpm
test:held-out`) contains harder variants of the SAME three describe blocks.
On re-placement, rotate the probes before the retake — keep the categories
fixed (rejection propagation under chaining, timing shape under fake timers,
cleanup on failure paths) but change the specifics: durations and task counts,
which link of the chain rejects, Error vs non-Error reasons, sync-throw vs
rejection sites, sync vs async cleanup. Never reuse the exact values a learner
has already seen, and never show the held-out file to the learner.
