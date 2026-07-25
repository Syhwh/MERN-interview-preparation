# 09 — Async Retry (fixed delay)

**Difficulty**: Mid-Senior · **Time box**: 25 min · **Topics**: retries, timers, failure semantics, async control flow

## Statement

Transient failures — a dropped connection, a brief 503 — usually succeed if you just try
again a moment later. You need a small `retry` helper that re-runs an async operation a
bounded number of times with a fixed pause between tries, and gives up cleanly with the
last error if it never succeeds.

Implement `retry(fn, { attempts = 3, delayMs = 100 })`. (This is the fixed-delay version;
backoff, jitter, and cancellation are the senior-tier exercise.)

## Requirements

1. `retry(fn, options)` calls `fn(attempt)` where `attempt` is the **1-based** try number.
2. It resolves with the first successful result.
3. Between failed attempts it waits a **fixed** `delayMs`. No delay is waited after the
   final attempt.
4. After `attempts` failures it rejects with the **last** error.
5. A synchronous throw from `fn` is treated exactly like a rejection.
6. `attempts` must be a positive integer, else throw a `RangeError` synchronously.

## Defined behavior (pinned)

- `delayMs` of `0` is permitted (retries with no pause).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Fixed delay only — no exponential backoff, jitter, `shouldRetry`, or `AbortSignal`.
- `vi.useFakeTimers()` drives the tests.

## Example

```js
const data = await retry(() => fetch('/flaky').then((r) => r.json()), {
  attempts: 5,
  delayMs: 200,
})
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/09-async-retry-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/09-async-retry-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
