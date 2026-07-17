# Solution notes — Debounce

## Approach

A closure holds four pieces of state: the live `timer` handle, the last `args`, the last
`this`, and the last `result`. `lastArgs !== null` is the single "a trailing invocation is
owed" flag — `pending()`, `flush()`, and the trailing edge all read it.

Every call snapshots `args`/`this` and (re)arms one timer:

- If no timer is running, this is the **leading edge** of a burst. With `leading: true`
  we invoke immediately; `invoke()` clears `lastArgs` so an isolated leading call won't
  fire again on the trailing edge.
- If a timer is already running, we `clearTimeout` and re-arm — the window slides to the
  latest call.

`onTrailingEdge` clears the timer and invokes only if `lastArgs` is still set. `invoke()`
snapshots-then-clears the pending state before calling `fn.apply(thisArg, args)`, so
re-entrancy and the leading/trailing bookkeeping stay consistent, and stores the return in
`result`.

## Key decisions & tradeoffs

- **One timer, reset per call** — the defining move of debounce. Stacking a new
  `setTimeout` per call without clearing the old one would fire N times, not once.
- **`lastArgs` as the owed-flag** — avoids a separate boolean that can drift out of sync
  with the args. Clearing it inside `invoke()` makes "leading fired, nothing owed" and
  "trailing already fired" the same state.
- **Wrapper returns the last result, not a promise** — debounce is inherently "answer not
  ready yet", so early calls return `undefined`. Callers who need the eventual value use
  `flush()` or pass a callback into `fn`. Documented rather than papered over.
- **`flush()` clears the timer before invoking** so a subsequent tick can't double-fire;
  with nothing owed it returns `result` untouched.

## Complexity

- Each call: O(1) — one timer reset, one args capture.
- Space: O(1) — a fixed set of closure variables regardless of burst length.

## What interviewers probe next

- *"How does this differ from throttle?"* — Debounce fires once the caller goes quiet
  (resets the clock each call); throttle guarantees at most one call per window while the
  caller keeps going. Debounce can starve forever under a continuous stream; throttle can't.
- *"What breaks if `fn` is async?"* — nothing here, but overlapping trailing invocations
  aren't serialized; if `fn` returns a promise you'd track in-flight work to avoid races.
- *"Why arrow vs function internally?"* — the internal `debounced` must be a real
  `function` so `this` binds to the caller; `flush`/`cancel`/`pending` are arrows because
  they close over the shared state and never need their own `this`.
- *"maxWait?"* — lodash adds a cap so a never-idle stream still fires periodically; you'd
  track the first-call time and force an invocation once `now - firstCall >= maxWait`.
