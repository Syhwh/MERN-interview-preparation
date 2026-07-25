# Solution — Microtask ordering

## Approach

The engine drains work in tiers: all synchronous code first, then the single
microtask queue to exhaustion (including microtasks that microtasks spawn), then
one macrotask (timer) — after which the microtask queue is drained again, and so on.
The four helpers each lean on one facet of that model.

- **`recordOrder`** validates eagerly (nothing schedules if any step is malformed),
  then enqueues one job per step by kind: `sync` runs inside a promise executor (which
  runs synchronously); `microtask` uses `queueMicrotask`; `then` uses
  `Promise.resolve().then`; `await` uses an async IIFE that `await undefined` (one
  microtask); `macrotask` uses `setTimeout(…, 0)`. Because the scheduling loop is
  synchronous, every job is *enqueued* in input order — so within the shared microtask
  tier, execution order equals input order. `Promise.all` gates the returned log until
  all steps have run.
- **`flushMicrotasks`** resolves via `queueMicrotask`. Since the queue is FIFO, a job
  queued *now* runs after everything queued before it — so awaiting it guarantees the
  earlier microtasks have drained. It never touches timers.
- **`runSequenced`** is the canonical `for … of` with `await` inside the loop: awaiting
  each task parks the function and lets the previous task's microtasks settle before the
  next starts. Validation throws synchronously; the run is async.
- **`deferToMacrotask`** schedules with `setTimeout(…, 0)` and returns a `cancel()` that
  `clearTimeout`s while still pending, using a `pending` flag so a second `cancel()` (or
  one after the run) returns `false`.

## Key decisions & tradeoffs

- **`await undefined` for the `await` kind**: an `await` on a non-thenable costs exactly
  one microtask tick, landing in the same FIFO position as a `.then` registered at that
  moment. This is what lets the suite treat `then` and `await` as interchangeable in
  ordering — a real, testable property, not an implementation detail.
- **Eager synchronous validation**: bad `kind`/`fn` is a programmer error, so it throws
  before scheduling. Deferring it into a rejection would hide the mistake behind the
  event loop. The contrast with async operational failures is the teaching point.
- **`Promise.all` to collect** rather than counting completions by hand: simpler, and it
  propagates a throwing step as a rejection instead of hanging.

## Complexity

O(n) scheduling and O(n) space for n steps/tasks. No polling, no wall-clock delays — all
ordering comes from queue semantics, so the tests run instantly under fake timers.

## What interviewers probe next

- **"Where does `await` sit relative to `setTimeout`?"** Microtasks (including every
  `await` resumption) drain completely before the next timer fires — a starving loop of
  self-requeueing microtasks can delay a `setTimeout(…,0)` indefinitely.
- **"Why does `runSequenced` need `await` in the loop — isn't that an anti-pattern?"**
  Here serialization is the contract (each task depends on the previous settling). The
  anti-pattern is `await`-in-loop when the tasks are independent and could run under
  `Promise.all`; naming *which* situation you're in is the senior signal.
- **"How would you flush both queues?"** `flushMicrotasks` only drains microtasks; a full
  flush needs a macrotask hop (`setTimeout`/`setImmediate`) followed by another microtask
  drain — which is exactly what a fake-timer `advanceTimersByTimeAsync` models.
