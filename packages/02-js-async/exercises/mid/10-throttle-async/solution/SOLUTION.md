# Solution notes — createLimiter (concurrency cap)

## Approach

A closure over an `active` counter and a FIFO `queue` of `{ task, resolve, reject }`.
`limit(task)` pushes an entry and calls `next`. `next` starts a task only while
`active < maxConcurrency`: it increments `active`, runs the task, settles that call's
promise, and in a `finally` decrements `active` and calls `next` again to pull the next
queued task. The queue is FIFO, so tasks start in the order they were submitted.

## Key decisions & tradeoffs

- **`active` gate in `next`, not in `limit`** — every path that could free or fill a slot
  ends by calling `next`, so there is one place that decides whether another task may
  start. No slot is ever double-counted.
- **`finally` frees the slot on both outcomes** — a rejected task must release its slot too,
  or the limiter slowly deadlocks as failures accumulate. The rejection still propagates to
  that call's own promise.
- **`Promise.resolve().then(task)`** normalizes a synchronous return or throw into a
  promise, so sync and async tasks share one path and a sync throw doesn't escape `next`.
- **FIFO queue preserves start order**, which callers rely on for fairness (no starvation of
  early submissions) — `Array.shift` off the front.
- **Validate `maxConcurrency`** up front (`RangeError`) — a `0`/negative/fractional cap is a
  programming error, caught before any task is queued.

## Complexity

- `limit`: O(1) enqueue. Overall O(n) task starts; at most `maxConcurrency` in flight.
- `Array.shift` is O(n); a head index avoids it on very hot paths.

## What interviewers probe next

- *"How do you guarantee the cap is never exceeded?"* — The `active < maxConcurrency` check
  is the only place a task starts, and `active++` happens synchronously before the task
  runs; the high-water test asserts it.
- *"What if a task never settles?"* — Its slot is held forever; pair with `withTimeout` per
  task to bound it.
- *"Preserve result order vs completion order?"* — Each `limit` call returns its own promise,
  so `Promise.all` over them yields input order regardless of who finishes first.
- *"Add dynamic concurrency or priorities?"* — Swap the FIFO array for a priority queue, or
  make `maxConcurrency` adjustable and re-run `next` when it grows.
