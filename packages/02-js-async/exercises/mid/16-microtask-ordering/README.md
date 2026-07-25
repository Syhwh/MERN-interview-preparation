# 16 — Microtask ordering

**Difficulty**: Mid · **Time box**: 35 min · **Topics**: event loop, microtasks vs macrotasks, `queueMicrotask`, `await` scheduling, `setTimeout`

**Feeds**: `02-js-async/senior/01-promise-from-scratch` (implements the state machine you're observing here) and `01-js-core/senior/07-microtask-batcher` (coalesces same-tick work using exactly these primitives). This exercise is the observe-it rung before those build-it ones.

## Statement

You are debugging code whose output depends on *when* callbacks run, not just *what* they do. Before you can reason about a promise implementation or a microtask batcher, you need a precise model of the two queues the engine drains: the microtask queue (`queueMicrotask`, `.then` reactions, `await` resumptions) and the macrotask/timer queue (`setTimeout`). This exercise makes that model observable and controllable.

You implement four usage-level helpers. You do **not** implement a promise — you use the platform's scheduling primitives and pin down their ordering.

## Requirements

1. `recordOrder(steps)` — `steps` is an array of `{ kind, fn }` where `kind` is one of `'sync' | 'microtask' | 'then' | 'await' | 'macrotask'`. Schedule each `fn` according to its kind, collect each `fn()`'s return value into a log **in actual execution order**, and resolve a promise with that log once every step has run.
2. `flushMicrotasks()` — return a promise that resolves only after every microtask already queued at the moment of the call has run. Must not advance the timer queue.
3. `runSequenced(tasks)` — run an array of thunks strictly one after another: each task starts only after the previous task's returned value has settled. Resolve with the array of results in order.
4. `deferToMacrotask(fn)` — schedule `fn` to run on the macrotask queue (after all pending microtasks). Return a handle `{ cancel() }` where `cancel()` prevents the run if it hasn't happened yet and returns `true`, or returns `false` if `fn` already ran or was already cancelled.

## Edge cases you must handle

- Within one `recordOrder` call, all `sync` steps' values are logged before any `microtask`/`then`/`await` step, which are all logged before any `macrotask` step — regardless of input order.
- `microtask`, `then`, and `await` steps share one FIFO queue: among them, log order follows input order.
- `runSequenced` on an empty array resolves to `[]`; a task that returns a non-promise is still awaited before the next starts.
- `deferToMacrotask(fn).cancel()` called twice returns `true` then `false`.
- Invalid input is a programmer error: `recordOrder`/`runSequenced` on a non-array, an unknown `kind`, or a non-function `fn`/task throws `TypeError` **synchronously** (before anything is scheduled).

## Constraints

- Plain modern JS. No external libraries. Use the platform primitives (`queueMicrotask`, `Promise`, `setTimeout`); do not reimplement them.
- No busy-waiting and no fixed `setTimeout` delays to "order" microtasks — rely on the actual queue semantics.

## Example

```js
const log = await recordOrder([
  { kind: 'macrotask', fn: () => 'timer' },
  { kind: 'sync', fn: () => 'sync' },
  { kind: 'then', fn: () => 'then' },
  { kind: 'microtask', fn: () => 'micro' },
])
// log === ['sync', 'then', 'micro', 'timer']

const handle = deferToMacrotask(() => console.log('ran'))
handle.cancel() // true — prevented; nothing logs
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/16-microtask-ordering` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/16-microtask-ordering` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
