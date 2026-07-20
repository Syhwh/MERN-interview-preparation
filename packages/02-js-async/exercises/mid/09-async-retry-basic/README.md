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

## Edge cases you must handle

- Succeeds on the 2nd attempt → `fn` called twice, one delay waited.
- All attempts fail → rejects with the **last** error.
- `attempts: 1` → a single try, no delay scheduled.
- Exact delay timing between attempts (boundary-exact under fake timers).
- Sync throw handled identically to an async rejection.

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- A **resolved falsy value** (`0`, `''`, `false`, `null`) is a **success**, not a failure —
  it is returned immediately without another attempt.
- The **rejection reason is passed through unchanged** — any thrown value (not just an
  `Error`) surfaces as the final rejection.
- `attempts` must be a **positive integer**: `0`, negatives, and non-integers (e.g. `2.5`)
  throw a `RangeError` synchronously.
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

## What a strong answer looks like

- A recursive `run` with a 1-based attempt counter; resolves on success, reschedules on
  failure only while attempts remain.
- Normalizes sync throws into rejections so both failure modes share one path.
- Rejects with the **last** error and schedules **no** trailing delay after the final try.
- Validates `attempts` up front instead of misbehaving on `0`/negative.
- Can describe exactly what the senior version adds (backoff, jitter, predicate, abort).

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/09-async-retry-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/09-async-retry-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
