# Solution notes — attempt / withCleanup

## Approach

- **`attempt`** — two `try` blocks. The first wraps `fn()` alone: a throw there happened
  *before* a promise existed, so it is a **synchronous** failure (`kind: 'sync'`). If `fn()`
  returned without throwing, the second `try` `await`s that value; a rejection there is an
  **asynchronous** failure (`kind: 'async'`). Success flows out of the second block as
  `{ ok: true, value }`. In every branch the caught binding is returned as `error`, so the
  original value's identity is preserved.
- **`withCleanup`** — `try { return await task() } finally { await cleanup() }`. `finally`
  runs on both paths; awaiting it delays settlement until cleanup finishes. Because nothing
  is caught, a failing task's original error propagates untouched *after* cleanup.

## Key decisions & tradeoffs

- **Why two try blocks, not one?** A single `try { await fn() }` cannot tell a sync throw
  from an async rejection — both land in the same `catch`. Splitting the call from the
  `await` is the only way to attribute the failure kind.
- **Return the error, don't rebuild it.** `{ error }` keeps the reference (and stack). A
  `new Error(String(err))` would read the same but break `toBe` identity and lose the stack.
- **`finally`, not duplicated cleanup.** Calling `cleanup()` in both a `catch` and after the
  `try` risks running it twice or skipping a path. `finally` runs exactly once, always.
- **Not swallowing.** `withCleanup` deliberately has no `catch`; the task's rejection is the
  caller's to handle. Cleanup is a side effect, not an error handler.

## Complexity

- Both are O(1) control-flow wrappers; they add one promise each and no extra allocation
  beyond the result object.

## What interviewers probe next

- *"What if `cleanup` itself throws?"* — In plain `try/finally`, a throw in `finally`
  replaces the task's error. If you must preserve the task error, capture it first and
  rethrow it after a guarded cleanup (`try { await cleanup() } catch {}`), or surface both
  via `AggregateError`.
- *"How does this become a retry?"* — `attempt` already turns a rejection into data; loop
  while `!result.ok`, re-invoking the task function, until a success or an attempt budget is
  hit. That is mid/09-async-retry-basic.
- *"Why is `kind` useful?"* — Callers often retry async failures (transient network) but not
  sync ones (programmer error / bad input). Tagging the kind lets them decide.
