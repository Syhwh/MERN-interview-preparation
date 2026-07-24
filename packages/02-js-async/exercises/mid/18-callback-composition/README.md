# 18 — Callback composition

**Difficulty**: Mid · **Time box**: 35 min · **Topics**: function composition, the `next()`-chain, continuation-passing, the onion model, short-circuiting, call-once guards

**Feeds**: `02-js-async/senior/07-middleware-compose` (koa-compose from scratch). This is the usage-level rung that first makes the `(ctx, next)` chain and its onion before/after ordering observable — **synchronously**. Senior/07 makes it async, guards double-`next` across the whole stack, and short-circuits errors through the onion.

## Statement

A stack of concerns wrapped around a core — logging, auth, tracing — is the shape behind Express/Koa middleware, Redux middleware, and most plugin systems. Underneath the async machinery it is one small idea: a chain of `(ctx, next) => void` functions where each decides whether (and when) to hand control to the next one by calling `next()`. Before building the async engine you need a working feel for that chain **sync** — where the control flow is a plain call stack you can read top to bottom.

You implement four usage-level helpers. You do **not** build a promise, a scheduler, or an async dispatcher — everything here is synchronous. You compose plain functions, drive a `next()`-chain by hand, and pin down the two behaviors that chain gives you for free: **short-circuiting** (a step that doesn't call `next()` stops the descent) and the **onion** (work before `next()` runs on the way in, work after it runs as the stack unwinds).

## Requirements

1. `compose(fns)` — compose synchronous **unary** functions **right-to-left**: `compose([f, g, h])(x)` returns `f(g(h(x)))` (the rightmost function sees the input first). An empty array yields the **identity** function. Throws a `TypeError` synchronously if `fns` is not an array of functions.
2. `runSteps(steps, ctx)` — run `(ctx, next) => void` steps **in order**, threading the same `ctx` through all of them. A step continues the chain by calling `next()`; a step that returns **without** calling `next()` **halts** the chain — later steps never run. Returns the (same) `ctx`. Throws a `TypeError` synchronously if `steps` is not an array of functions.
3. `applyMiddleware(middlewares)` — return a reusable `run(ctx) => ctx`. Each middleware is `(ctx, next) => void` and may run code **before AND after** its `next()` call. Threading `ctx` through the chain, **before-next** code runs outside-in (mw1 → mw2 → …) and **after-next** code runs inside-out (… → mw2 → mw1) — the onion. A middleware that skips `next()` short-circuits the descent, but upstream **after-next** code still runs. `run` returns `ctx`. Validation is **eager**: `applyMiddleware` itself throws a `TypeError` if `middlewares` is not an array of functions, before `run` is ever called.
4. `once(fn)` — wrap `fn` so it runs **at most once**. The first call invokes `fn` (forwarding all arguments) and returns its result; every later call **throws** an `Error`. A non-function `fn` is a `TypeError`. This is a taste of senior/07's double-`next` guard: wrap a `next` in `once(next)` and a second `next()` throws.

## Edge cases you must handle

- `compose([])` is the identity: `compose([])(x) === x` (same reference for objects).
- `compose` is right-to-left, not left-to-right — order is observable with non-commutative functions.
- `runSteps` with an empty step list runs nothing and returns `ctx` unchanged.
- A `runSteps` step that skips `next()` halts the chain: assert the later steps' effects are absent.
- `applyMiddleware` before/after ordering is exact: `['a↓', 'b↓', 'c↓', 'c↑', 'b↑', 'a↑']`.
- A middleware that skips `next()` short-circuits: downstream before-code never runs, but upstream after-`next` code still runs.
- `applyMiddleware([])` returns a runner that just returns its `ctx`.
- The returned runner is **reusable** across independent `ctx` objects, and mutating the input array after construction does not change its behavior (same for `compose`).
- `once(fn)` second (and every later) call throws — and the wrapped `fn` is invoked **exactly once**, never re-run.
- Invalid input is a programmer error surfaced as a `TypeError`, thrown **synchronously**: a non-array (or an array with a non-function element) for `compose`/`runSteps`/`applyMiddleware`; a non-function `fn` for `once`. The call-twice violation in `once` is a plain `Error`, **not** a `TypeError` — the two channels are distinct.

## Constraints

- Plain modern JS (ESM). No external libraries. Everything is **synchronous** — no promises, no timers, no `async`.
- Composed / returned functions must be reusable: calling them again (or with a different `ctx`) starts clean.
- Mutating an input array after a helper returns must not change the returned function's behavior.

## Example

```js
compose([(s) => `(${s})`, (s) => `${s}!`])('hi') // '(hi!)' — rightmost runs first: 'hi'→'hi!'→'(hi!)'

const ctx = runSteps(
  [
    (c, next) => { c.log = ['auth']; next() },
    (c) => { c.log.push('gate') },      // no next() → halts here
    (c, next) => { c.log.push('never'); next() },
  ],
  {},
)
// ctx.log === ['auth', 'gate']

const log = []
const mw = (name) => (_c, next) => { log.push(`${name}↓`); next(); log.push(`${name}↑`) }
applyMiddleware([mw('a'), mw('b')])({})
// log === ['a↓', 'b↓', 'b↑', 'a↑']

const start = once(() => 'started')
start()   // 'started'
start()   // throws Error('once: wrapped function already called')
```

## What a senior answer looks like

- **One dispatch shape for both `runSteps` and `applyMiddleware`**: a recursive `dispatch(i)` that hands step `i` a `next` which runs `dispatch(i + 1)`. Recognizing that short-circuit and the onion are the *same* mechanism (skip `next` vs. do work around it), not two features, is the insight senior/07 scales up.
- **Right-to-left `compose`** stated crisply — a right fold — and the empty case correctly the identity, not a thrown error.
- **Eager, synchronous validation** at build time for `compose`/`applyMiddleware` (a mis-built stack is a programming error), with the error *type* deliberately chosen: `TypeError` for bad input, plain `Error` for the `once` call-twice guard.
- **Defensive copy** of the input array so a later mutation can't silently change a built runner — and awareness that the returned runners are reusable across `ctx` objects.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/18-callback-composition` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/18-callback-composition` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
