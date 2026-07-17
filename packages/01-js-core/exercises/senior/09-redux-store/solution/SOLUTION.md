# Solution notes — Redux with middleware (from scratch)

## Approach

The core store is the mid variant: closure-held `currentReducer`/`currentState`,
an `isDispatching` guard on both `dispatch` and `getState`, copy-on-write
listener snapshots, a private `INIT` action, and an identity-preserving
`combineReducers`. The senior additions are three higher-order functions layered
on top:

1. **`compose`** — one `reduce`: `(a, b) => (...args) => a(b(...args))`. The
   `reduce` (no seed) collapses the array right-to-left because each step wraps
   the accumulator *inside* the next call. `compose()` returns identity and
   `compose(f)` returns `f` untouched — the two base cases a bare `reduce` can't
   express (an empty `reduce` throws; a single-element one returns the element,
   which happens to be correct, but the explicit guard documents intent).

2. **The `createStore` enhancer path** — before building anything, detect the
   overload (`preloadedState` is a function, `enhancer` omitted → shift it into
   `enhancer`). If an enhancer exists, hand it `createStore` itself and let it
   build the store: `enhancer(createStore)(reducer, preloadedState)`. The base
   store is only constructed on the no-enhancer path, so enhancers get full
   control over creation.

3. **`applyMiddleware`** — the crux. It first builds the *plain* store, then a
   `middlewareAPI` whose `dispatch` is `(...args) => dispatch(...args)` — a thunk
   over a **mutable `dispatch` binding**. Each middleware is called with that API
   (producing the `next => action` layer), then `dispatch` is reassigned to
   `compose(...chain)(store.dispatch)`. Because the API closed over the *variable*,
   not its value, every middleware now dispatches through the fully-composed
   chain — so a middleware can re-dispatch and re-enter the pipeline. Until that
   reassignment happens, `dispatch` is a stub that throws, which is what makes
   "dispatching during construction" fail loudly.

`thunk` is the canonical middleware: `({dispatch, getState}) => next => action =>`
— if `action` is a function, invoke it with `(dispatch, getState)` (that
`dispatch` is the full chain, so nested dispatches re-enter); otherwise `next(action)`.

## Key decisions & tradeoffs

- **Mutable-binding dispatch vs. threading dispatch through.** Capturing a mutable
  `let dispatch` is the standard Redux trick. The alternative — passing the final
  dispatch back into each middleware — requires two passes or a mutable API object
  anyway. The closure-over-variable version is the cleanest expression and is
  exactly why re-dispatch works.
- **`compose(...chain)(store.dispatch)` direction.** With `applyMiddleware(a, b)`,
  `chain = [aLayer, bLayer]` and `compose` yields `aLayer(bLayer(base))`. Dispatch
  enters `a` first, whose `next` is `b`, whose `next` is base → onion order
  `a-before, b-before, base, b-after, a-after`. Getting this backwards is the most
  common bug; it's tested explicitly.
- **Layering over forking.** `applyMiddleware` returns `{ ...store, dispatch }`, so
  `subscribe`/`getState`/`replaceReducer` are the untouched base store — only
  `dispatch` is wrapped. No duplicated store logic.
- **Base dispatch keeps its guards.** Middleware wraps dispatch; it doesn't remove
  the action validation or the re-entrancy guard. A plain action still flows to the
  guarded base at the end of the chain.
- **`thunk` is the async seam.** It's deliberately the only impure-ish piece: the
  place where a function action can perform side effects and orchestrate dispatches.
  Everything else stays a pure fold.

## Complexity

- `compose`: O(#fns) to build; each dispatch is O(#middlewares) call frames.
- `dispatch`: O(#middlewares) + O(#slices) reducer fold + O(#listeners) notify.
- `applyMiddleware` construction: O(#middlewares).

## What interviewers probe next

- *"Why does `middlewareAPI.dispatch` wrap `dispatch` in an arrow instead of
  passing `dispatch` directly?"* — Because at map-time the composed `dispatch`
  doesn't exist yet. The arrow defers the lookup to call-time, by which point the
  mutable binding points at the full chain. Passing the value directly would freeze
  each middleware to the throwing construction stub.
- *"What's the difference between `next` and `dispatch` inside a middleware?"* —
  `next` goes one layer deeper (toward the reducer); `dispatch` restarts at the top
  of the chain. Use `next` to pass along, `dispatch` to kick off a new action.
- *"How does `thunk` enable async without the store knowing about promises?"* — The
  store only ever sees plain actions; the thunk swallows the function action,
  runs whatever async work, and dispatches plain actions as results arrive. The
  reducer stays pure and synchronous.
- *"Why must `compose` be right-to-left?"* — So the written order of
  `applyMiddleware(a, b)` reads as outer-to-inner: `a` is the outermost layer,
  matching how you'd read a stack of wrappers top-down.
