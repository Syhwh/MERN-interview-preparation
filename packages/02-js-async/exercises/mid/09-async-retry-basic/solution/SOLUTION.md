# Solution notes — retry (fixed delay)

## Approach

A recursive `run` inside a single `Promise` executor. Each `run` increments a 1-based
`attempt` counter, calls `fn(attempt)` (wrapped so sync throws become rejections), and on
success resolves. On failure it checks whether attempts are exhausted: if so, reject with
the **last** error; otherwise schedule the next `run` after a fixed `delayMs`. The delay
is only ever scheduled *between* attempts — never after the final one.

## Key decisions & tradeoffs

- **Fixed delay, on purpose.** No backoff, jitter, `shouldRetry`, or `AbortSignal` — those
  belong to the senior retry-with-backoff exercise. Keeping this one minimal makes the
  control flow the focus.
- **`Promise.resolve().then(() => fn(attempt))`** unifies sync-throw and async-reject into
  one rejection path, so `fn` can be either flavor without special-casing.
- **Reject with the last error, no trailing wait.** Waiting `delayMs` after the final
  attempt would be pure latency with no retry to follow — a classic off-by-one that the
  boundary test pins down.
- **1-based attempt number** passed to `fn` lets callers log "attempt 2 of 3" and is the
  natural counter for a future backoff formula.
- **Validate `attempts`** up front (`RangeError`) so a nonsensical `0`/negative fails fast
  rather than resolving/looping strangely.

## Complexity

- O(attempts) invocations in the worst case; one pending timer at a time.

## What interviewers probe next

- *"Add exponential backoff?"* — Replace the fixed `delayMs` with `base * factor ** (attempt-1)`,
  optionally capped and jittered (the senior version).
- *"Retry only some errors?"* — Add a `shouldRetry(err, attempt)` predicate consulted before
  scheduling the next attempt.
- *"Cancel mid-wait?"* — Thread an `AbortSignal`: reject on abort and `clearTimeout` the
  pending delay.
- *"Why reject with the last error, not the first?"* — The last is the most recent evidence
  of why it's still failing; some designs aggregate all errors instead.
