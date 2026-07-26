# 05 — Try / Catch / Await

**Difficulty**: junior · **Time box**: 25 min · **Topics**: try/catch, await, finally, error handling, rejected promises

## Statement

Every `await` can fail: the promise it waits on may reject. The tool for that is a
`try`/`catch` block wrapped around the `await`, and `finally` for the "run this no matter
what" cleanup. This exercise is about catching failures *without losing information* — you
must report **what** failed, **how** it failed, and hand back the **original** error, never
a wrapped copy.

Implement two functions:

- `attempt(fn)` — runs `fn` and returns a result object instead of throwing. It separates a
  **synchronous throw** (`fn` throws before returning) from an **asynchronous rejection**
  (`fn` returns a promise that rejects).
- `withCleanup(task, cleanup)` — runs `task`, then **always** runs and awaits `cleanup`
  (whether the task succeeded or failed), and finally resolves with the task's value or
  rejects with the task's original error. Like native awaited `finally`, if `cleanup`
  itself rejects, that cleanup reason overrides either task outcome.

`fn`, `task`, and `cleanup` are all **functions** you call.

## Signatures

```js
attempt(fn: () => T | Promise<T>):
  Promise<{ ok: true, value: T } | { ok: false, error: unknown, kind: 'sync' | 'async' }>

withCleanup(task: () => T | Promise<T>, cleanup: () => void | Promise<void>): Promise<T>
```

## Requirements

1. `attempt(fn)` resolves with `{ ok: true, value }` when `fn` returns a value or resolves.
2. If `fn` **throws synchronously**, resolve with `{ ok: false, error, kind: 'sync' }`.
3. If `fn` returns a promise that **rejects**, resolve with `{ ok: false, error, kind: 'async' }`.
4. In both failure cases, `error` is the **original** thrown/rejected value — same reference,
   never wrapped in a new `Error`.
5. `attempt` itself never rejects — every outcome is a resolved result object.
6. `withCleanup(task, cleanup)` runs `cleanup` (and awaits it) on **both** the success and
   the failure path.
7. On success `withCleanup` resolves with the task's value; on failure it rejects with the
   task's **original** error — after `cleanup` has finished successfully.
8. If `cleanup` rejects, `withCleanup` rejects with the cleanup reason, whether `task`
   succeeded or failed.

## Constraints

- No external libraries. Plain modern JS (ESM). Use `async`/`await` (not `.then` chains).
- Do not swallow failures: `withCleanup` must reject on a failing task, not resolve.
- Do not wrap or re-`throw new Error(...)`. Re-throwing the *same* value is fine; creating a
  new one loses the original identity and stack.
- Do not swallow a cleanup rejection. Awaited `finally` follows normal promise semantics:
  its rejection becomes the returned promise's rejection.

## Example

```js
// attempt — success
await attempt(() => 42)                 // { ok: true, value: 42 }
await attempt(async () => 'hi')         // { ok: true, value: 'hi' }

// attempt — sync throw vs async rejection
const boom = new Error('nope')
await attempt(() => { throw boom })     // { ok: false, error: boom, kind: 'sync' }
await attempt(async () => { throw boom })// { ok: false, error: boom, kind: 'async' }

// withCleanup — cleanup runs on success AND failure
let closed = false
await withCleanup(() => 'value', () => { closed = true }) // 'value', closed === true

closed = false
await withCleanup(() => { throw boom }, () => { closed = true })
  .catch((e) => e)                      // rejects with boom, but closed === true first
```

## What NOT to do

- Do **not** wrap the error: `{ error: new Error(String(err)) }` throws away the original.
  Return the caught value as-is.
- Do **not** treat every failure as `'async'`. A plain function that `throw`s fails
  **synchronously** — that happens before any `await`.
- Do **not** let `withCleanup` swallow the task's error by catching and returning. It must
  reject; only `cleanup` goes in the `finally`.
- Do **not** skip `cleanup` on the failure path. That is the whole point of `finally`.

## Feeds

**Feeds**: mid/09-async-retry-basic — retrying a failing task builds directly on catching an
`await` and re-running a task function.

## Hints

<details>
<summary>Hint 1 — two try blocks, two kinds of failure</summary>

Call `fn()` inside a first `try`. If that line throws, the failure is **synchronous** —
you never got a promise back. Catch it and return `kind: 'sync'`. If it *didn't* throw, you
now hold whatever `fn` returned; `await` it inside a **second** `try`. A rejection there is
**asynchronous** — `kind: 'async'`.
</details>

<details>
<summary>Hint 2 — finally always runs</summary>

```js
try {
  return await task()
} finally {
  await cleanup()
}
```

`finally` runs whether the `try` returned normally or threw. Because you do not `catch`, the
task's error keeps propagating after `cleanup` completes — the caller still sees the
rejection. If `cleanup` rejects, its reason replaces the pending return or throw, matching
native `finally` semantics.
</details>

<details>
<summary>Hint 3 — keep the original error</summary>

`catch (error) { return { ok: false, error, kind: 'sync' } }` — the `error` binding *is* the
thrown value. Return it directly. `expect(result.error).toBe(boom)` checks reference
identity, so a new `Error` with the same message would still fail the test.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/05-try-catch-await` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/05-try-catch-await` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
