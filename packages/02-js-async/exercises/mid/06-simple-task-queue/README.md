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

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- A **synchronous throw** in a task is isolated exactly like a rejection — only its own
  promise rejects and the queue keeps draining.
- The queue is **reusable**: `onIdle()` re-arms across drain cycles, and multiple pending
  `onIdle()` waiters all resolve on the same drain.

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

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/06-simple-task-queue` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/06-simple-task-queue` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
