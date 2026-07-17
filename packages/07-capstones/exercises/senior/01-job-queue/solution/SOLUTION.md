# Solution notes — Prioritized Job Queue

## Approach

The design splits into four small machines that only touch each other through
well-defined transitions:

1. **Ready list** — a plain array kept sorted by `(priority desc, seq asc)` via
   binary-search insertion. The monotonic `seq` makes FIFO-within-priority a
   *structural guarantee*, not a hope that the sort is stable. `size` is just
   `queued.length` — no shadow counter to drift.

2. **Scheduler** — one function, `startNext()`, is the only place a job can start.
   Every transition that could free capacity or add work funnels into it: `add`,
   a job settling, `resume()`. The `while (!paused && activeCount < concurrency)`
   guard is therefore the single line that enforces the concurrency invariant —
   there is nowhere else to get it wrong.

3. **Job lifecycle** — `execute()` owns one admitted job end-to-end: attempt →
   catch → `retry` event → backoff sleep → pause gate → next attempt. The job
   holds its concurrency slot for that whole lifecycle, including backoff waits.
   That is a deliberate architectural choice (see tradeoffs) and it makes the
   accounting trivial: `activeCount` is incremented once at admission and
   decremented once in a single `.finally`, so it cannot leak on any code path.

4. **Idle detection** — `isIdle()` is a *derived predicate*
   (`!paused && active === 0 && size === 0`) checked at each transition, never a
   stored flag. "Exactly one `idle` per drain" falls out for free: with N
   concurrent jobs finishing, only the last decrement satisfies the predicate.
   Excluding `paused` from idleness encodes the product decision that a paused
   queue is *suspended*, not *done* — which is what makes "clear while paused,
   then resume over an empty queue → `idle`" coherent.

Timeouts are implemented in `runAttempt()` as a `Promise.race` against a timer that
both rejects with a `TimeoutError` **and** aborts the attempt's `AbortController`.
Racing (rather than trusting the job to observe the signal) is what guarantees the
queue makes progress even against a job that ignores cancellation.

## Key decisions & tradeoffs

- **Backoff holds the concurrency slot.** The alternative — release the slot during
  backoff and re-enqueue the retry — gives better slot utilization but forces hard
  questions: does a waiting retry count in `size`? can `clear()` cancel it? does it
  re-compete on priority? Holding the slot keeps `active` monotonic per job, makes
  `onIdle` trivially correct, and matches the mental model "a flaky job is still
  *being worked on*". For a queue whose jobs are mostly I/O with short backoffs,
  the utilization loss is acceptable; I'd call this out in a design review as the
  first thing to revisit if retries become long-lived.
- **Jobs start synchronously from `add()`** when a slot is free. Deterministic and
  observable (`queue.active === 1` immediately after `add`), at the cost of the
  job function running before `add` returns. A `queueMicrotask` deferral would be
  the choice if callers needed to attach listeners *after* adding.
- **`Promise.race` for timeout, plus `attemptPromise.catch(() => {})` in the
  `finally`.** The abandoned attempt may reject long after the queue moved on;
  without marking it handled, a timed-out-then-failed job would crash the process
  with an unhandled rejection. The timer is cleared on both outcomes so a
  successful attempt doesn't leave a live timer (and doesn't abort a signal the
  job may still be holding).
- **Pause gate is a promise queue, re-checked in a `while` loop.** `resume()` can
  release waiters that get paused again before their microtask runs; the loop
  re-parks them instead of racing.
- **Events are a typed map** (`on<E extends keyof JobQueueEventMap>`), so payloads
  are checked at the call site with zero casts, and `emit` iterates a snapshot of
  the listener set so reentrant `add`/unsubscribe inside a handler can't corrupt
  iteration.
- **Storage-boundary cast, not `any`.** The ready list holds heterogeneous result
  types, so it stores `resolve` as `(value: unknown) => void` with a one-line
  justification comment — the only cast in the file, at the only place type
  information is genuinely erased.

## Complexity

- `add`: O(log n) search + O(n) splice for the ready list (array move). Fine to
  thousands of queued jobs; a proper priority heap makes it O(log n) but loses
  trivial FIFO stability (you'd re-add the seq tiebreak to the heap comparator).
- Start / settle / idle check: O(1) (plus O(listeners) per event emission).
- Space: O(queued + active) — no per-job timers except the single backoff or
  timeout timer actually pending.

## What interviewers probe next

- *"Why does a paused queue never report idle?"* — Because `onIdle` is used as
  "safe to shut down / everything settled". While paused, queued work may still
  exist or a retry may be parked at the gate; reporting idle would let a caller
  tear down under pending work. Making pause a first-class state in the idle
  predicate is the whole fix.
- *"How would you release the slot during backoff?"* — Re-enqueue a retry entry
  with its original `seq` (so it keeps its FIFO position), track it in a separate
  `waitingRetry` count included in the idle predicate, and decide whether
  `clear()` cancels it (probably yes, with the job's `add` promise rejecting
  `CancelledError` mid-retry).
- *"Cancellation of a running job, not just queued ones?"* — Give each admitted
  job its own `AbortController` chained with the timeout signal
  (`AbortSignal.any`), expose `queue.cancel(handle)`, and treat an abort like a
  non-retryable failure.
- *"What changes for a distributed queue?"* — Everything interesting: the ready
  list becomes shared storage with atomic claim (visibility timeouts instead of
  in-process slots), idle becomes a cluster-wide barrier, and events need an
  outbox. The value of this exercise's shape is that the *contract* (priorities,
  retry semantics, idle) survives that migration even though the mechanism doesn't.
