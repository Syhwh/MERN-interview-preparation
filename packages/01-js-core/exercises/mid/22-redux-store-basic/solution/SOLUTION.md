# Solution notes — Redux store (from scratch)

## Approach

Two functions built entirely on closures:

1. **`createStore`** holds four pieces of private state: `currentReducer`,
   `currentState`, an `isDispatching` flag, and a listener collection. `dispatch`
   validates the action at the boundary, flips `isDispatching` around the single
   `currentState = currentReducer(currentState, action)` call (in a `try/finally`
   so a throwing reducer still clears the flag), then notifies a **snapshot** of
   the listeners. The constructor dispatches a private `INIT` action so every
   reducer materializes its default state before any user code runs.

2. **`combineReducers`** folds a `{ slice: reducer }` map into one reducer. It
   walks the keys once, calls each slice reducer, and tracks a `hasChanged` flag.
   If nothing changed *and* the key count matches, it returns the **original**
   state object — the referential-equality guarantee `useSelector`/`connect`
   rely on to skip renders.

## Key decisions & tradeoffs

- **Copy-on-write listeners.** A dispatch iterates `currentListeners`, which is
  aliased to `nextListeners` at the start of the notify loop. `subscribe`/
  `unsubscribe` call `ensureCanMutateNextListeners()` — which clones the map only
  if it's still shared with the in-flight snapshot — before mutating. Result:
  changes during a notify are deferred to the *next* dispatch, and the running
  loop can't be corrupted. This is exactly Redux 4's mechanism; the naive
  "iterate the live array" approach breaks when a listener unsubscribes itself.
- **A `Map` of id→listener** (rather than an array) makes unsubscribe O(1) and
  keeps the idempotency trivial: a per-subscription `isSubscribed` flag short-
  circuits repeat calls, and `delete` on an absent id is a no-op anyway.
- **`isDispatching` guards both `dispatch` and `getState`.** The invariant is
  that a reducer computes purely from its arguments — reading the store or
  dispatching mid-reduce is a bug, so both throw rather than silently misbehave.
- **Private init action.** `@@interview/INIT` + a random suffix so a user reducer
  can't pattern-match and hijack initialization.
- **`TypeError` at the boundary**, not a bare string throw — action validation is
  a programmer-error contract, and a typed error is catchable and debuggable.
- **Identity preservation includes key-count.** Comparing `keys.length` against
  `Object.keys(state).length` catches stripped legacy keys as a change, so a
  `preloadedState` carrying stale keys produces a fresh, cleaned object.

## Complexity

- `dispatch`: O(#slices) for the reducer fold + O(#listeners) to notify.
- `subscribe`/`unsubscribe`: O(1) amortized (a `Map` set/delete; the copy-on-write
  clone is O(#listeners) but only once per dispatch boundary).
- Space: O(#listeners) + one state tree.

## What interviewers probe next

- *"Why snapshot the listeners instead of iterating the live list?"* — Because a
  listener may subscribe or unsubscribe during notification. Mutating the array
  you're looping over skips or double-fires listeners; the snapshot makes the set
  of notified listeners well-defined per dispatch.
- *"Why does `combineReducers` return the same reference when nothing changed?"* —
  So downstream `===` checks (memoized selectors, `React.memo`, `connect`) can
  bail out in O(1). Returning a fresh object every time would force re-renders on
  every unrelated action.
- *"What breaks if `dispatch` didn't guard re-entrancy?"* — Nested dispatches
  interleave reducer runs on a half-updated tree, and listeners fire against
  inconsistent state. Redux forbids it outright.
- *"Where would middleware plug in?"* — `dispatch` returns the action precisely so
  it can be wrapped: `applyMiddleware` composes a chain of
  `({getState, dispatch}) => next => action => …` around the base dispatch. That's
  the senior variant of this exercise.
