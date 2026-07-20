# 04 — Poll Until

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: timers, polling, cancellation, cleanup

## Statement

Some resources are only "ready" eventually: a provisioned VM, a job status flipping to
`complete`, a file appearing on disk. You poll a check function on an interval until it
succeeds — but you also need a hard ceiling so a stuck resource doesn't hang forever.

Implement `pollUntil(fn, { intervalMs, timeoutMs })`.

## Requirements

1. `pollUntil` calls `fn` immediately (no initial wait), then every `intervalMs` until
   `fn` returns a **truthy** value, and resolves with that value.
2. `fn` may be synchronous or return a promise; both are supported.
3. If `timeoutMs` elapses before `fn` succeeds, reject with a `TimeoutError`
   (`name === 'TimeoutError'`).
4. If `fn` throws or its promise rejects, reject with that error (stop polling).
5. No timers may remain pending once the returned promise settles (success, timeout, or
   error).

## Edge cases you must handle

- Immediately truthy → resolves on the first poll with no wait.
- Succeeds on the 3rd poll → `fn` called exactly 3 times.
- Fixed cadence: one call immediately, then one per `intervalMs`.
- Called with **no options** → uses the default interval/timeout.
- Never truthy → rejects with `TimeoutError` after `timeoutMs`.
- `fn` throwing/rejecting on **any** poll (not just the first) → rejects with that error.
- Every falsy value (`0`, `''`, `null`, `false`, `undefined`) means "keep polling".
- Deadline fires while an async `fn()` is still pending → `TimeoutError`; the late resolution is
  dropped and no timer leaks.
- After settling, `vi.getTimerCount()` is `0` (no leaked interval/deadline timers).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use timers, not busy-waiting. Chain `setTimeout` rather than `setInterval` so slow
  polls don't overlap.
- `vi.useFakeTimers()` drives the tests.

## Example

```js
const vm = await pollUntil(() => api.getStatus(id).then((s) => s === 'running' && s), {
  intervalMs: 2000,
  timeoutMs: 60_000,
})
```

## What a strong answer looks like

- First poll fires immediately; subsequent polls are chained `setTimeout`s.
- A single overall deadline timer governs the timeout, independent of poll cadence.
- Clears **both** the interval and the deadline timer on every settle path.
- Handles sync and async `fn` through one `await fn()` path; treats truthiness as the signal.
- Guards the "deadline fired while fn() was pending" race with a `settled` flag.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/04-poll-until` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/04-poll-until` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
