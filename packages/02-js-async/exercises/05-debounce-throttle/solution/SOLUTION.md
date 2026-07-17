# Solution notes — Debounce & Throttle

## Approach

One state machine, four pieces of state, no queues:

- `lastCallTime` — when the wrapper was last *called*
- `lastInvokeTime` — when `fn` last actually *ran* (also the burst anchor for maxWait)
- `lastArgs` / `lastThis` — the most recent call context, consumed (cleared) on invoke
- `timerId` — the single live timer

Everything is derived from those. `shouldInvoke(time)` answers "is the burst over
(`sinceCall >= waitMs`) or is the maxWait guarantee due (`sinceInvoke >= maxWaitMs`)?"
The timer callback doesn't assume it fired at the right moment: it re-checks
`shouldInvoke` and, if a call landed mid-wait, **re-arms itself for exactly the time
still owed** (`remainingWait`). That's what makes one timer sufficient — we never need
a timer per call, and we never clear/reset timers on the hot call path.

The subtle invariant: `invoke` clears `lastArgs` *before* calling `fn`, and
`trailingEdge` only fires when `lastArgs` is set. That single rule yields the
leading+trailing contract for free — a lone leading fire consumed the args, so there is
nothing left for the trailing edge to fire with; a second call during the wait re-arms
`lastArgs` and the trailing edge delivers it with the *last* call's `this`/args.

`throttle` is one line: `debounce(fn, wait, { leading, trailing, maxWaitMs: wait })`.
With `maxWaitMs === waitMs`, the "burst went quiet" condition and the "maxWait is due"
condition can never both be far away — one of them triggers every `waitMs`, which is
precisely throttle's contract. Different `leading` default (`true`), same machine.

## Key decisions & tradeoffs

- **Derived time checks vs flag soup**: encoding the semantics as two timestamp
  comparisons keeps the branch count low and makes maxWait a one-line addition. The
  alternative (per-feature booleans set in handlers) is where hand-rolled debounces
  grow their bugs.
- **`lastInvokeTime` is set at burst start even when `leading: false`** — it anchors the
  maxWait countdown to the burst's beginning, so the first forced fire happens at
  `maxWaitMs` after the burst started, not after some later invocation.
- **`flush` clears the physical timer** before running the trailing edge. Leaving the
  timeout live (as lodash does) is *observably* safe — the expired callback finds
  `lastArgs` empty and does nothing — but clearing it avoids a dead wakeup and makes
  `pending()` and reality agree.
- **`cancel` resets `lastCallTime`/`lastInvokeTime`**, which is what makes the next call
  a *fresh burst* (leading fires again). Forgetting this is the classic cancel bug: the
  wrapper stays throttled by ghost history.
- **Stale return values**: calls that don't invoke return the previous result. The
  honest alternative is returning a promise per call; that changes the API's shape and
  cost, so we match lodash and document it.

## Complexity

- O(1) time per call; O(1) space per wrapper (one timer, one saved call context).
- No allocation on the suppressed-call path beyond the rest-args array.

## What interviewers probe next

- *"Why does `throttle(fn, w)` equal `debounce(fn, w, { maxWaitMs: w })`?"* — Debounce
  delays until `w` of quiet **or** `w` since the last invocation, whichever comes first.
  With both bounds equal to `w`, an invocation is guaranteed every `w` under load
  (throttle's cap) and still fires the trailing edge when calls stop.
- *"What happens to the return value of suppressed calls?"* — They get the stale last
  result. If the caller needs every call's eventual value, debounce should return a
  shared promise that settles on the next invocation — discuss the cancellation
  semantics that forces on you (`cancel` must reject or leave it forever pending).
- *"How would `requestAnimationFrame` throttling differ?"* — Frame-aligned trailing edge,
  no wait parameter, must handle document-hidden (rAF stops firing); use it for paint
  work, timer throttle for I/O.
- *"What breaks if you use `Date.now()` polling instead of timers?"* — Busy loops or
  intervals burn CPU, and system-clock jumps (NTP, suspend/resume) fire early or never.
  Monotonic timer scheduling is the contract; we test that a clock jump alone fires
  nothing.
