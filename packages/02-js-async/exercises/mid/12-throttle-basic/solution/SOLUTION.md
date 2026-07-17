# Solution notes — Throttle (time-based)

## Approach

One closure variable — `timer` — is the window gate. `timer === null` means "no window
open, the next call is a leading edge"; a non-null `timer` means "inside a window, suppress
and remember".

- **Leading edge** (`timer === null`): invoke `fn.apply(this, args)` immediately, stash the
  result, and `openWindow()` (a single `setTimeout(onWindowEnd, waitMs)`).
- **Inside the window**: don't invoke; overwrite `lastArgs`/`lastThis` so the trailing edge
  replays the *latest* suppressed call.
- **`onWindowEnd`**: clear `timer`. If `trailing` and a suppressed call is pending, invoke
  with the last args/this and immediately `openWindow()` again — the trailing invocation is
  itself the leading edge of the next window, so we never double-fire or leave a gap. If
  nothing is pending, the throttle goes idle and the next call is a fresh leading edge.

`.cancel()` clears the timer and the pending args together, resetting to the idle state.

## Key decisions & tradeoffs

- **`timer` as the sole gate** — no timestamp arithmetic (`Date.now() - lastRun`). With
  fake timers a single `setTimeout` is exact at the boundary and easy to reason about.
  Timestamp-based throttles are also valid but invite off-by-one bugs at the edge.
- **Trailing call re-opens the window** — matches lodash's behavior: a steady stream fires
  at a fixed cadence (`waitMs` apart) rather than pausing after each trailing call. The
  cost is one extra idle timer after the final trailing call, which harmlessly closes with
  nothing pending.
- **Leading always on** — this variant fixes the leading edge (unlike lodash's configurable
  `leading`), keeping the surface small. `trailing` is the one knob that matters for the
  "drop the tail vs. flush the tail" decision.
- **Last args win** — a burst coalesces to the most recent call, which is what event
  throttling wants (latest scroll position, latest resize dimensions).

## Complexity

- Each call: O(1) — one timer check, optional one `setTimeout`.
- Space: O(1) — a fixed set of closure variables regardless of burst length.

## What interviewers probe next

- *"Throttle vs. the concurrency limiter in `10-throttle-async`?"* — Different axes: this
  caps invocations **per unit time**; that caps tasks **in flight at once**. Same word,
  unrelated mechanics — naming them apart is the tell.
- *"Throttle vs. debounce?"* — Throttle guarantees a call every `waitMs` while activity
  continues (leading fire, steady cadence); debounce waits for silence and can starve
  forever under a continuous stream.
- *"Why does the trailing call reopen the window?"* — so a sustained firehose produces a
  regular cadence instead of stalling one window after each trailing fire. Drop the
  `openWindow()` call and a continuous stream would fire in bursts of two with gaps.
- *"How would you add a `flush()`/`pending()` API like debounce?"* — track whether a
  trailing call is owed (`lastArgs !== null`) and expose it; `flush` would clear the timer
  and invoke immediately if owed.
