# 10 — Throttle Async (concurrency limiter)

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: concurrency control, queues, back-pressure, closures

## Statement

Firing 500 `fetch`es at once will get you rate-limited, exhaust sockets, or OOM the box.
You want to run many async tasks but cap how many are in flight at any moment — a sliding
window that starts a queued task the instant a running one finishes.

Implement `createLimiter(maxConcurrency)`.

## Requirements

1. `createLimiter(maxConcurrency)` returns a `limit(task)` function. `task` is a
   `() => Promise` (or a value).
2. At most `maxConcurrency` tasks run concurrently; the rest queue.
3. Queued tasks start in submission order (FIFO), each as a running slot frees.
4. Each `limit(task)` call resolves (or rejects) with that task's own outcome.
5. A rejected task frees its slot and does not block the queue.
6. `maxConcurrency` must be a positive integer, else throw a `RangeError` synchronously.

## Edge cases you must handle

- Active count never exceeds `maxConcurrency` (track a high-water counter).
- Queued tasks run as slots free up.
- All calls resolve with the correct results, in input order.
- `maxConcurrency >= task count` → everything runs at once.
- Invalid `maxConcurrency` (`0`, negative, fractional, non-number) → `RangeError`.

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- A **synchronous value** task resolves with that value; a **synchronous throw** becomes a
  rejection and frees the slot (both normalized through `Promise.resolve().then(task)`).
- A **rejected task frees its slot** so the rest of the queue keeps draining.
- The limiter is **reusable** across successive waves and stays capped each time.
- Invalid `maxConcurrency` also covers `NaN` and `Infinity` (both non-integers) → `RangeError`.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Do not busy-wait or poll; drive the queue from task completion.
- `vi.useFakeTimers()` drives the tests.

## Example

```js
const limit = createLimiter(5)
const results = await Promise.all(urls.map((u) => limit(() => fetch(u)))) // ≤ 5 in flight
```

## What a strong answer looks like

- A single `next()` that starts a task only while `active < maxConcurrency`, called after
  every enqueue and every completion — one authority over the slot count.
- Frees the slot in a `finally` so failed tasks don't leak capacity, while still rejecting
  the caller's promise.
- FIFO queue for fair start order; each call returns its own promise so `Promise.all`
  yields input order.
- Normalizes sync tasks/throws via `Promise.resolve().then(task)`.
- Validates `maxConcurrency` up front rather than misbehaving on bad input.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/10-throttle-async` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/10-throttle-async` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
