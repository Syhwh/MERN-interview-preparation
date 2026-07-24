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

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- A task returning a **synchronous value** resolves with that value; a **synchronous
  throw** becomes a rejection of that call's promise and frees the slot.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Do not busy-wait or poll; drive the queue from task completion.
- `vi.useFakeTimers()` drives the tests.

## Example

```js
const limit = createLimiter(5)
const results = await Promise.all(urls.map((u) => limit(() => fetch(u)))) // ≤ 5 in flight
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/10-throttle-async` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/10-throttle-async` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
