# 04 — Retry with Exponential Backoff

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: exponential backoff, AbortSignal, error design (`cause`), timer cleanup, injectable jitter

## Statement

Your payment-webhook processor calls flaky upstream APIs. The ad-hoc retry loops
scattered through the codebase have every classic bug: they retry non-retryable
errors (400s), they hammer the upstream with fixed 100ms delays during outages, they
can't be cancelled — so a shutdown hangs for the full backoff schedule — and when
they finally give up they throw the *last* error with no trace that four attempts
happened. You're replacing them with one deliberate utility.

Implement `retry(fn, options)` and a `RetryError` class.

```js
const result = await retry((attempt) => callUpstream(payload), {
  retries: 4,
  baseDelayMs: 200,
  factor: 2,
  maxDelayMs: 5_000,
  jitter: (delay, attempt) => Math.random() * delay, // full jitter in production
  shouldRetry: (error) => error.status >= 500,
  signal: controller.signal,
  onRetry: (error, attempt, delayMs) => log.warn({ attempt, delayMs }, error.message),
})
```

## Requirements

1. `retry(fn, options?)` calls `fn(attempt)` with the **1-based** attempt number and
   resolves with its value on the first success. `fn` may return a promise or a
   plain value; a **synchronous throw** is treated exactly like a rejection.
2. `retries` (default `3`) is the number of **extra** attempts after the first — so
   `retries: 3` means at most 4 calls, and `retries: 0` means a single attempt.
3. Delay before retry *n* (1-based failure count) is
   `min(baseDelayMs * factor^(n-1), maxDelayMs)` — defaults `baseDelayMs: 100`,
   `factor: 2`, `maxDelayMs: Infinity` give the sequence 100, 200, 400, …
4. `jitter(computedDelay, attempt)` (default: identity) maps the capped delay to the
   delay actually waited. It is **injectable precisely so tests are deterministic**;
   production callers pass full jitter (`(d) => Math.random() * d`) to avoid
   thundering herds.
5. `shouldRetry(error, attempt)` (default: always `true`) is consulted after every
   failure. If it returns `false`, reject **immediately with the underlying error**
   (not a `RetryError`) — a 400 is not worth wrapping.
6. When all attempts fail, reject with a `RetryError` whose `.attempts` is the total
   number of calls made and whose `.cause` is the last underlying error. It must be
   an `Error` subclass with `name === 'RetryError'`.
7. `onRetry(error, attempt, delayMs)` (optional) fires before each backoff wait —
   never after the final failure.
8. **Abort**: if `signal` is already aborted, reject immediately with
   `signal.reason` **without calling `fn`**. Aborting during a backoff wait rejects
   promptly with `signal.reason` — and the pending timer must be **cleared** (no
   leaked timers; the tests assert `vi.getTimerCount() === 0`).

## Edge cases you must handle

- `retries: 0` → exactly one call; failure rejects with `RetryError` (`attempts: 1`)
- Exact delay sequence 100 → 200 → 400 with defaults (fake-timer verified, boundary-exact)
- `maxDelayMs` caps the sequence (e.g. base 100, factor 10, cap 250 → 100, 250, 250)
- `jitter` receives `(computedDelay, attempt)` and its return value is what's actually waited
- `shouldRetry` returning `false` → underlying error, no further calls, no pending timers
- Abort **before** the first call → `signal.reason`, `fn` never invoked
- Abort **mid-wait** → prompt rejection with `signal.reason`, timer cleaned up
- Success after N failures → resolves with the value, `fn` called exactly N+1 times
- `fn` throwing synchronously on some attempts and rejecting on others — same treatment
- `RetryError.cause` is the **last** error when attempts fail with different errors
- `jitter` returning `0` retries on the next tick with no measurable wait (timers stay clean)
- A provided but never-aborted `signal` is inert; success leaves no pending timers/listeners

## Constraints

- No external libraries. Plain modern JS (ESM).
- One `setTimeout` per backoff wait, and every code path that leaves the wait early
  must `clearTimeout` and remove its `abort` listener — no leaks in either direction.
- No busy-waiting, no polling the signal.

## Example

```js
let calls = 0
const flaky = () => {
  calls++
  if (calls < 3) throw new Error(`failure ${calls}`)
  return 'delivered'
}

await retry(flaky, { retries: 3, baseDelayMs: 100 })
// waits 100ms, then 200ms → resolves 'delivered', calls === 3

await retry(() => { throw new Error('always') }, { retries: 1 })
// ✗ RetryError: All 2 attempts failed   (.attempts === 2, .cause.message === 'always')
```

## What a senior answer looks like

- A plain `for` loop over attempts with one `try/catch` — `await fn(attempt)` unifies
  sync throws and rejections; no recursion, no state machine
- A self-contained `wait(ms, signal)` helper whose abort path **clears the timer**
  and whose timer path **removes the abort listener** — both directions, symmetric
- `RetryError extends Error` using the native `cause` option
  (`super(msg, { cause })`), carrying `attempts` — machine-readable failure, not
  string parsing
- Checks `shouldRetry` *before* deciding between "underlying error" and "exhausted →
  `RetryError`", and never sleeps after the final failure
- Backoff math isolated in one expression (`Math.min(base * factor ** (n-1), cap)`)
  with jitter applied *after* the cap, and `onRetry` told the post-jitter truth
- Can explain **why full jitter beats exact exponential** for herd behavior, and why
  jitter is injected rather than baked in (determinism at the seams)

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/04-retry-with-backoff` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/04-retry-with-backoff` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
