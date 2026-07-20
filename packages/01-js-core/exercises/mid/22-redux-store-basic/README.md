# 22 — Redux store (from scratch)

**Difficulty**: Mid-Senior · **Time box**: 45 min · **Topics**: closures, the observer pattern, reducers, immutability, state identity

## Statement

Every React/Redux app leans on a tiny state container: a single state tree, a
pure reducer that folds actions into the next state, and a subscription list
that lets views re-render. You've used `redux` a hundred times — now build the
core of it yourself, **with no `redux` dependency**, so you actually understand
what `dispatch` guarantees and what it forbids.

Implement `createStore` and `combineReducers`. This is the store *without* the
middleware/enhancer machinery (that's the senior variant) — but with all the
subtle correctness rules that make Redux predictable: dispatch re-entrancy
guards, snapshot-per-dispatch subscriber semantics, and reference-identity
preservation in `combineReducers`.

```js
const store = createStore(reducer, preloadedState)
store.getState()
store.dispatch({ type: 'INCREMENT' })
const unsubscribe = store.subscribe(() => render(store.getState()))
store.replaceReducer(nextReducer)
```

## Requirements

1. **`createStore(reducer, preloadedState?)`** returns `{ getState, dispatch,
   subscribe, replaceReducer }`. On creation it dispatches a private init action
   so every reducer yields its default state.
2. **`dispatch(action)`**: the action must be a plain object with a **string**
   `type` — otherwise throw a `TypeError`. It runs `state = reducer(state,
   action)`, notifies all subscribers, and **returns the action**. Dispatching
   while the reducer is running throws `"Reducers may not dispatch actions."`.
3. **`getState()`** returns the current state, and throws if called while the
   reducer is executing.
4. **`subscribe(listener)`** returns an `unsubscribe` function. Listeners fire on
   every dispatch. Unsubscribe is **idempotent**. Subscribe/unsubscribe take
   effect on the **next** dispatch: each dispatch iterates a snapshot of the
   listener list taken when it began (exactly like real Redux).
5. **`replaceReducer(next)`** swaps the active reducer and dispatches an init
   action so any brand-new slices get their default state.
6. **`combineReducers(reducersMap)`** returns a single reducer that routes each
   slice key to its reducer. It **throws** if any slice reducer returns
   `undefined` (for any action, including init). It **returns the same state
   object reference** when no slice changed (identity preservation) and a **new
   object** when any slice changed. State keys that no reducer owns are stripped.

## Edge cases you must handle

- Dispatching a non-object, or an action with a missing/non-string `type` → `TypeError`
- An empty-string `type` (`''`) is a *valid* action — it is a string, so it must not throw
- A non-function reducer, `nextReducer`, or listener, or a non-function
  `combineReducers` slice → `TypeError` (boundary guard)
- Dispatching from inside a reducer → throws
- Calling `getState()` while dispatching → throws
- A `combineReducers` slice reducer returning `undefined` → throws
- State identity is unchanged (`===`) when nothing changed; a new object when it did
- `preloadedState` overrides reducer defaults; unknown keys are stripped
- `unsubscribe()` is idempotent and only affects the next dispatch
- Subscribing during a dispatch is not seen until the next dispatch
- A counter + todos store driven end-to-end

## Constraints

- No external libraries — **no `redux`**. Plain modern JS (ESM).
- Reducers are pure: never mutate state; return new references on change.
- Subscriber notification must iterate a stable snapshot, so a listener that
  subscribes/unsubscribes mid-notify can't corrupt the in-progress loop.

## Example

```js
const counter = (state = 0, action) =>
  action.type === 'INCREMENT' ? state + 1 : state

const store = createStore(counter)
store.getState()                    // 0
const off = store.subscribe(() => console.log(store.getState()))
store.dispatch({ type: 'INCREMENT' }) // logs 1
off()
store.dispatch({ type: 'INCREMENT' }) // state is 2, nothing logged
```

## What a strong answer looks like

- An `isDispatching` flag guarding both `dispatch` re-entry and `getState` — the
  invariant that a reducer sees a frozen world.
- Copy-on-write listener lists (a `currentListeners`/`nextListeners` pair, or a
  `Map` snapshot) so subscribe/unsubscribe during a notify are deferred to the
  next dispatch instead of mutating the live loop.
- `combineReducers` that tracks a `hasChanged` flag and returns the *original*
  state object when every slice is referentially unchanged — the cheap `===`
  that powers `connect`/`useSelector` bail-outs.
- A private, unguessable init action type so user reducers can't intercept it.
- `dispatch` returns the action (enables middleware chaining later) and validates
  at the boundary with a real `TypeError`, not a string throw.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/22-redux-store-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/22-redux-store-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
