# 07 — Middleware Compose

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: async control flow, the onion model, closures, promise error propagation, reentrancy

## Statement

Your HTTP framework, your job runner, and your CLI all grew the same shape: a stack of
concerns (logging, auth, tracing, error recovery) wrapped around a core handler, where
each layer can do work **before and after** everything inside it, and can catch errors
thrown anywhere downstream. That shape has a name — the onion model — and one canonical
engine: Koa's `compose`. You are building it from scratch.

Implement `compose(middlewares)`. It takes an array of async middleware functions
`async (ctx, next) => { ... }` and returns a single composed function
`(ctx, finalNext?) => Promise`.

```js
const handler = compose([
  async (ctx, next) => {          // outermost layer
    const start = Date.now()
    await next()                  // ← everything inside runs here
    ctx.duration = Date.now() - start
  },
  async (ctx, next) => {
    if (!ctx.user) return         // short-circuit: downstream never runs
    await next()
  },
  async (ctx) => {                // innermost — may ignore next entirely
    ctx.body = await load(ctx)
  },
])

await handler(ctx)
```

Calling `await next()` inside middleware `i` runs middleware `i + 1` (and everything
inside it) to completion, then resumes `i` where it left off. Errors thrown anywhere
downstream surface at the `await next()` call site, where an upstream `try/catch` can
recover.

## Requirements

1. `compose(middlewares)` returns `(ctx, finalNext?) => Promise`.
2. **Eager validation, synchronous throw**: if `middlewares` is not an array, or any
   element is not a function, `compose` itself throws a `TypeError` — before any
   invocation.
3. **Onion execution order**: code before `await next()` runs outside-in
   (mw1 → mw2 → mw3), code after it runs inside-out (mw3 → mw2 → mw1). All of it shares
   the same `ctx` object.
4. **Short-circuit**: a middleware that never calls `next()` stops the descent —
   downstream middleware never runs, upstream after-`next` code still runs.
5. **Double-`next` guard**: calling `next()` a second time within one middleware makes
   the composed promise reject with `new Error('next() called multiple times')`.
6. **Error propagation**: a rejection (or synchronous throw) in any middleware
   propagates upstream through the `await next()` chain. An upstream `try/catch` can
   swallow it and recover; if nobody catches, the composed promise rejects. A
   synchronous throw must become a rejection — the composed function itself never
   throws synchronously (after the eager validation in #2).
7. **`finalNext`**: when provided, it is invoked as the innermost `next` — after the
   last middleware calls `next()` — with the same `(ctx, next)` signature.
8. **Resolution value**: the composed promise resolves with the return value of the
   first middleware (values flow back out through the chain).
9. **Reusable and reentrant**: the composed function can be called many times, with
   different `ctx` objects, **including concurrently**. The double-`next` guard is
   per-invocation state — two in-flight runs must not interfere.

## Edge cases you must handle

- Empty middleware array → resolves; with `finalNext`, calls it
- Single middleware, with and without calling `next()`
- Middleware that skips `next()` → downstream skipped, upstream after-code runs
- `next()` called twice in one middleware → rejection with the exact message
- mw2 catches mw3's thrown error via `try/catch` around `await next()` and recovers —
  the composed promise resolves and mw3's after-code never runs
- Uncaught downstream error → composed promise rejects with that error
- Synchronous `throw` in a middleware → rejection, not a sync throw
- `compose('not an array')` and `compose([fn, 42])` → synchronous `TypeError`
- The same composed function running concurrently on two ctx objects: each invocation
  keeps its own trace and its own double-`next` guard
- One concurrent invocation calling `next()` twice rejects alone — the other completes
- `finalNext` is just "the middleware past the end": its own `next()` resolves once to
  `undefined`, and calling it a second time trips the same double-`next` guard (rejection)
- An error thrown by `finalNext` propagates as a rejection like any other middleware error
- A synchronous middleware that returns a plain (non-promise) value resolves with it

## Constraints

- No external libraries (this *is* koa-compose — don't import it). Plain modern JS (ESM).
- No `ctx` mutation by `compose` itself — the engine is transparent; only middleware
  touches `ctx`.
- O(n) dispatch per invocation; no rebuilding of the chain per call beyond what
  dispatch needs.
- Mutating the input array after `compose` returns must not change an existing
  composed function's behavior (defensive copy).

## Example

```js
const trace = []
const handler = compose([
  async (ctx, next) => { trace.push('a↓'); await next(); trace.push('a↑') },
  async (ctx, next) => { trace.push('b↓'); await next(); trace.push('b↑') },
  async () => { trace.push('core') },
])
await handler({})
// trace: ['a↓', 'b↓', 'core', 'b↑', 'a↑']
```

## What a senior answer looks like

- A recursive `dispatch(i)` that returns a promise, with `next` being
  `() => dispatch(i + 1)` — the entire engine in ~15 lines
- The double-`next` guard is one `lastIndex` variable **declared inside the composed
  function**, making reentrancy automatic — spotting that the guard must be
  per-invocation, not per-compose, is the senior tell
- `try { return Promise.resolve(fn(ctx, next)) } catch (err) { return Promise.reject(err) }`
  — sync throws normalized into rejections so the composed function's contract is
  uniformly async
- Validation is eager and synchronous (a config error should fail at build time, not on
  the first request), while execution errors are always rejections
- Can explain *why* `await next()` gives you after-hooks and error boundaries for free —
  the call stack **is** the middleware stack
- Treats `finalNext` as just "the middleware at index n" rather than a special case
  bolted on

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/07-middleware-compose` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/07-middleware-compose` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
