# 06 — Simple Task Queue

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: sequential execution, FIFO, class state, failure isolation

## Statement

Some resources tolerate exactly one operation at a time: a serial port, a migration
runner, an API with a strict "no overlapping writes" rule. You need a queue that accepts
work from anywhere and runs it strictly one-at-a-time in arrival order, where one task
failing doesn't poison the rest.

Implement a `TaskQueue` class with concurrency 1.

## Requirements

1. `add(task)` — `task` is a `() => Promise` (or a value). Enqueue it and return a promise
   that settles with **that task's** result.
2. Tasks run strictly **FIFO and sequentially** — the next starts only after the previous
   settles.
3. A rejected task rejects **only its own** promise; the queue keeps processing the rest.
4. `size` — the number of unfinished tasks (queued + the one currently running).
5. `onIdle()` — resolves when the queue has drained; resolves immediately if already idle.

## Edge cases you must handle

- A task rejecting mid-queue does not stall the queue — later tasks still run.
- Adding a task while one is running enqueues it (runs after the current one).
- `onIdle()` resolves when the queue drains.
- `onIdle()` on an empty/idle queue resolves immediately.

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- A task returning a **plain value** (not a promise) resolves with that value.
- A **synchronous throw** in a task is isolated exactly like a rejection — only its own
  promise rejects and the queue keeps draining.
- `size` returns to `0` once the queue drains, even after a task rejected.
- `onIdle()` resolves **even when the draining task(s) rejected**.
- The queue is **reusable**: `onIdle()` re-arms across drain cycles, and multiple pending
  `onIdle()` waiters all resolve on the same drain.
- A task **enqueued from within an `onIdle()` callback** runs on the re-armed drain loop
  (no second concurrent loop is ever spawned — concurrency stays 1).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Concurrency is fixed at 1. Keep internal state private (class private fields).
- `vi.useFakeTimers()` drives the tests.

## Example

```js
const q = new TaskQueue()
const a = q.add(() => migrate('001'))
const b = q.add(() => migrate('002')) // waits for 001, even if 001 rejects
await q.onIdle()
```

## What a strong answer looks like

- A single drain loop guarded by a `running` flag — `add` never spawns a second loop.
- Captures each task's `resolve`/`reject` so a `try/catch` in the loop isolates failures
  without swallowing them (the caller's promise still rejects).
- `size` reflects queued + running; `onIdle` parks resolvers flushed on drain.
- Private fields for internal state — no global/shared mutable state.
- Can extend the design to concurrency N by swapping the boolean flag for an active counter.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/06-simple-task-queue` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/06-simple-task-queue` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
