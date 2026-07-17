# Solution notes — Debounce & Throttle (the basics)

## Approach

Both are closures over a single `setTimeout` id plus the latest call's `args`/`this`.

- **Debounce (trailing)**: every call clears the outstanding timer and starts a fresh
  one. The timer *is* the state — while it's alive the caller is "still typing"; when it
  finally expires, the caller has been quiet for `waitMs` and we fire once with the last
  captured `args`/`this`. Capturing on every call (not just the first) is what makes the
  trailing fire reflect the *latest* input rather than a stale closure.

- **Throttle (leading + one trailing)**: `lastInvokeTime` (undefined while idle) drives
  the decision. The first call of an idle period fires immediately (leading). Calls
  inside the window don't fire but stash their args and, if no timer is pending, schedule
  a single trailing call for the remaining window. Once the window fully elapses with no
  activity, the next call is treated as a fresh leading edge again. A lone leading call
  schedules nothing, so it never echoes as a phantom trailing call.

## Key decisions & tradeoffs

- **Which one to reach for**: *debounce = wait for quiet* (typeahead, autosave, resize);
  *throttle = at most once per interval* (scroll/mousemove, progress, analytics). Picking
  the wrong tool is the classic bug — a debounced scroll handler never runs until the
  user stops scrolling.
- **Fixed behavior, no options**: trailing-only debounce and leading+trailing throttle
  are the 90% defaults. Options (`leading`/`trailing`/`maxWait`) belong in the sibling
  deep-dive exercises; folding them in here would bury the mental model in flags.
- **One trailing timer, never stacked**: throttle guards `if (timerId === undefined)`
  before scheduling, so a fast call stream can't pile up N timers — a common naive bug.
- **`cancel()` clears the retained `args`/`this` too**, not just the timer, so a cancelled
  wrapper holds no references and can't leak or echo.
- **Return value**: both fire asynchronously, so there is nothing meaningful to return
  synchronously; the wrappers return `void`. The full lodash version caches and returns
  the last result — noted as a follow-up, not required here.

## Complexity

- Every call is O(1): one `clearTimeout` + one `setTimeout` (debounce) or a timestamp
  comparison and at most one `setTimeout` (throttle). No queues, no scans.

## What interviewers probe next

- *"Turn your throttle into a debounce (or vice versa)."* — Debounce with
  `maxWait === wait` *is* throttle: the max-wait guarantee forces a fire every window
  even as the quiet timer keeps resetting. See `senior/05-debounce-throttle`.
- *"How would you add leading/trailing flags?"* — A `{ leading, trailing }` options
  object gating each edge; that's exactly `11-debounce-basic` / `12-throttle-basic`.
- *"Return value and `flush()`?"* — Cache the last result to return synchronously, and
  add `flush()` to fire the pending trailing call immediately and `pending()` to expose
  whether a timer is armed.
- *"Why capture `this` and `args` every call?"* — So the deferred fire uses the newest
  input; capturing only on the first call is a real, subtle bug in many hand-rolled
  implementations.
