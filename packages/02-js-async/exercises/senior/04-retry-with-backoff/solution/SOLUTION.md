# Solution notes — Retry with Exponential Backoff

## Approach

The whole policy fits in one `for` loop over attempts with a single `try/catch`:

1. **`await fn(attempt)` unifies every outcome.** A plain return value, a fulfilled
   promise, a rejected promise, and a synchronous throw all funnel through the same
   `try/catch` — no `Promise.resolve().then(() => fn(...))` gymnastics, no separate
   sync-throw branch to forget.

2. **Failure triage, in order:** `shouldRetry(error, attempt)` first — a
   non-retryable error (a 400, a validation failure) rejects as *itself*, because
   wrapping it would break callers' `catch (e) { if (e.status === 400) … }` logic.
   Then the exhaustion check — the last attempt's failure becomes
   `new RetryError(totalAttempts, error)`, carrying `attempts` and the native
   `cause` chain. Only if we're going around again do we compute a delay and sleep.
   Ordering matters: no backoff is ever scheduled after a final failure, which is
   why `vi.getTimerCount()` can assert zero on every rejection path.

3. **Backoff math in one expression.** `Math.min(base * factor ** (n-1), maxDelayMs)`
   is capped **before** `jitter` is applied, so a jitter like
   `(d) => Math.random() * d` maps into the intended budget — capping after would
   let the cap silently undo the jitter's distribution. `onRetry` receives the
   post-jitter delay: the number that will actually be waited, not the theoretical one.

4. **Abortable sleep with symmetric cleanup.** `wait(ms, signal)` races one
   `setTimeout` against one abort listener; whichever side wins tears down the
   other (`clearTimeout` on abort, `removeEventListener` on expiry). The loop also
   checks `signal.aborted` at the top of each iteration, covering both
   "aborted before the first call" (fn never invoked) and "aborted while fn was
   in flight" (no further attempts) — both rejecting with `signal.reason`, the
   standard AbortSignal contract.

## Key decisions & tradeoffs

- **Jitter is injected, not baked in.** Randomness at a seam makes the utility
  deterministic under test (identity default) while production passes full jitter.
  Baking `Math.random()` inside would force tests to mock globals or assert ranges.
- **`RetryError` wraps only exhaustion.** Three distinct rejection shapes, each
  meaningful: underlying error (`shouldRetry` veto), `signal.reason` (cancellation),
  `RetryError` (gave up). Collapsing them loses the caller's ability to branch.
- **`signal.reason` over a synthesized `AbortError`**: the aborter chose that reason
  (`controller.abort(new ShutdownError())`); replacing it discards information and
  diverges from `fetch`/`addEventListener` semantics.
- **Loop, not recursion.** `retryOnce().catch(() => retryOnce())` recursion is the
  common alternative; the loop keeps `attempt` in one place, has no stack growth,
  and reads top-to-bottom like the policy it implements.
- **Aborting mid-`fn` doesn't cancel `fn`.** Promises aren't cancellable; the utility
  guarantees no *further* attempts and prompt rejection during *waits*. Cancelling
  in-flight work requires `fn` itself to accept the signal — worth saying out loud.

## Complexity

- Time: O(attempts) invocations plus the sum of the (capped) delays; no polling.
- Space: O(1) — only loop locals; one live timer and one listener at most, both
  cleaned on every exit path.

## What interviewers probe next

- *"Why full jitter instead of exact exponential?"* — After a shared outage, exact
  backoff synchronizes all clients into retry *waves* (thundering herd) — the
  upstream sees spikes at 100, 200, 400ms. Full jitter (`random(0, capped)`) spreads
  the load uniformly; AWS's architecture blog measured it needing fewer total calls
  to converge.
- *"Should the first attempt's errors be kept, not just the last?"* — Easy
  extension: collect them and attach as `errors` (AggregateError-style) on
  `RetryError`. Last-error-as-`cause` is the 90% case; all-errors matters when
  failures differ (DNS then 503 then timeout).
- *"How would you add a retry budget / deadline?"* — A `maxTotalMs` option: track
  elapsed time and reject with `RetryError` when the *next* wait would exceed the
  deadline — or better, derive a combined signal with `AbortSignal.timeout()` and
  `AbortSignal.any()`.
- *"What about retrying only idempotent operations?"* — That's `shouldRetry`'s job at
  the call site (e.g. retry GET/PUT, never POST without an idempotency key) — the
  utility deliberately doesn't know about HTTP.
