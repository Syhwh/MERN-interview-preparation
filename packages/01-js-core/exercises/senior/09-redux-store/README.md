# 09 — Redux with middleware (from scratch)

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: closures, higher-order functions, function composition, the middleware/enhancer pattern, reducers

## Statement

"Implement Redux" is the classic senior JS interview. Not the reducer part —
anyone can fold actions into state — but the **enhancer and middleware system**:
the higher-order-function gymnastics that let `applyMiddleware(logger, thunk)`
wrap `dispatch` into an onion, where each layer can inspect an action, transform
it, short-circuit it, or dispatch new actions that re-enter the whole pipeline.

Build a working store container with **no `redux` dependency**: the same core as
the mid variant (`createStore`, `combineReducers`, dispatch guards, snapshot
subscribers) *plus* `compose`, `applyMiddleware`, the enhancer overload of
`createStore`, and a `thunk` middleware. Get the composition direction, the
re-entrant `dispatch`, and the construction-time guard exactly right.

```js
const store = createStore(reducer, preloadedState, applyMiddleware(thunk, logger))
// or, with no preloaded state:
const store = createStore(reducer, applyMiddleware(thunk))
```

## Requirements

1. **`createStore(reducer, preloadedState?, enhancer?)`** — same store surface as
   the mid variant (`getState`, `dispatch`, `subscribe`, `replaceReducer`; an
   init dispatch on creation; dispatch validation + re-entrancy guards; snapshot
   subscribers; identity-preserving `combineReducers`). **Overload**: if
   `preloadedState` is a function and `enhancer` is `undefined`, treat
   `preloadedState` **as** the enhancer. When an enhancer is present, return
   `enhancer(createStore)(reducer, preloadedState)`.
2. **`compose(...fns)`** — right-to-left composition: `compose(f, g, h)(x)` is
   `f(g(h(x)))`. `compose()` returns the identity function; `compose(f)` returns
   `f` itself. The right-most function may take multiple arguments.
3. **`applyMiddleware(...middlewares)`** — a store enhancer. Each middleware has
   the signature `({ getState, dispatch }) => next => action => result`. Build the
   chain so that the `dispatch` handed to every middleware routes through the
   **full** chain (a middleware may dispatch and re-enter the pipeline), while
   `next` calls the next middleware (or the base dispatch at the end). During
   middleware **construction**, calling `dispatch` must throw.
4. **`thunk`** — a middleware: if an action is a **function**, call it with
   `(dispatch, getState)` and return its result; otherwise `next(action)`.
5. **`combineReducers(reducersMap)`** — as in the mid variant: routes slices,
   throws on an `undefined` slice result, preserves state identity when nothing
   changed, and strips unowned keys.

## Edge cases you must handle

- `compose()` (identity), `compose(f)` (returns `f`), and `compose` of N functions
- Onion order: with `applyMiddleware(a, b)`, `a` wraps `b` wraps base dispatch —
  a logger records `before`/`after` around `next`, reading `getState` on each side
- A thunk that dispatches other (synchronous) actions updates state correctly
- A middleware's `dispatch` re-enters the full chain (other middlewares see it)
- The enhancer-as-second-argument overload, and `preloadedState` + enhancer as third arg
- Dispatching during middleware construction throws
- A middleware may short-circuit by **not** calling `next` (the reducer never runs)
- All the core-store guards carry over: bad action → `TypeError`, dispatch-in-reducer
  → throws, `getState` during dispatch → throws, identity preservation, snapshot subscribers

## Constraints

- No external libraries — **no `redux`**. Plain modern JS (ESM).
- `compose` must not special-case beyond 0 and 1 args — a single `reduce` handles N.
- Middleware must be pure higher-order functions; no shared mutable module state.
- The base `dispatch` still validates actions and guards re-entrancy — middleware
  wraps it, it doesn't replace those invariants.

## Example

```js
const logger = ({ getState }) => (next) => (action) => {
  console.log('before', action.type, getState())
  const result = next(action)
  console.log('after ', action.type, getState())
  return result
}

const store = createStore(counter, applyMiddleware(thunk, logger))

// A thunk: async-style action creator, dispatched synchronously here.
store.dispatch((dispatch) => {
  dispatch({ type: 'INCREMENT' })
  dispatch({ type: 'INCREMENT' })
})
store.getState() // 2
```

## What a senior answer looks like

- `applyMiddleware` builds `middlewareAPI.dispatch` as a *thunk over a mutable
  `dispatch` binding*, so middlewares capture the **fully-composed** dispatch even
  though it doesn't exist yet at map-time — and re-dispatching re-enters the chain.
- A construction-time `dispatch` that throws until the chain is assembled, so an
  eager middleware can't dispatch through a half-built pipeline.
- `compose` as one `reduce` — `(a, b) => (...args) => a(b(...args))` — with clean
  identity/single-fn base cases, not a hand-rolled loop.
- Reuses the core store untouched: `applyMiddleware` returns `{ ...store, dispatch }`,
  layering on top rather than forking `createStore`.
- Understands **onion order** and can explain why `compose(...chain)(store.dispatch)`
  produces outer-before → inner-before → inner-after → outer-after.
- Names the thunk tradeoff: it's the seam where async/side-effects enter an
  otherwise-synchronous, pure pipeline.

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/09-redux-store` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/09-redux-store` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
