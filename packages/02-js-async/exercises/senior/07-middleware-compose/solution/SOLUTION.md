# Solution notes — Middleware Compose

## Approach

The engine is a recursive dispatcher. `dispatch(i)` runs the middleware at index `i`,
handing it a `next` that is nothing more than `() => dispatch(i + 1)`:

```js
return Promise.resolve(fn(ctx, () => dispatch(i + 1)))
```

That one line is the onion model. When middleware `i` does `await next()`, it suspends
with `dispatch(i + 1)`'s promise on its stack; everything downstream runs inside that
promise; when it settles, `i` resumes after the `await`. Before-code runs outside-in as
the recursion descends, after-code runs inside-out as the promises resolve — **the call
stack is the middleware stack**. Error propagation needs zero extra code for the same
reason: a downstream rejection surfaces at the upstream `await next()`, where an
ordinary `try/catch` is an error boundary.

Three pieces of hardening around that core:

1. **Eager validation** in `compose` itself — non-array or non-function entries are a
   *build-time* mistake, so they throw a synchronous `TypeError` before any request
   flows. Execution-time failures, by contrast, are always rejections.
2. **Normalization** — `Promise.resolve(...)` wraps middleware that returns plain
   values; the surrounding `try/catch` converts synchronous throws into rejections. The
   composed function never throws synchronously after construction.
3. **The double-`next` guard** — `lastCalled` records the deepest index dispatched;
   `dispatch(i)` with `i <= lastCalled` means some middleware is invoking its `next` a
   second time → reject with `'next() called multiple times'`.

`finalNext` is not special-cased: it is simply "the middleware at index `n`", picked up
when dispatch walks off the end of the stack. It even receives a working `(ctx, next)`
signature for free.

## Key decisions & tradeoffs

- **Guard state lives inside `composed`, not inside `compose`** — this is the decision
  that makes or breaks reentrancy. One `lastCalled` per *invocation* means two
  concurrent runs (same handler, different ctx) can never trip each other's guard. Put
  it one scope out and the second concurrent request rejects spuriously — a bug that
  only shows under load, which is exactly why the tests run interleaved deferreds.
- **A single monotonic index vs a per-level "called" flag**: `i <= lastCalled` catches
  the double call at any depth with one integer. Per-middleware booleans work too but
  allocate per invocation; the index encodes the same invariant (dispatch depth only
  moves forward) for free.
- **Defensive copy of the input array**: `compose` is a build step; the returned
  handler should be immutable-in-behavior. Sharing the caller's array makes the handler
  change behavior at a distance (koa-compose doesn't copy — we consider that a wart).
- **`() => dispatch(i + 1)` vs `dispatch.bind(null, i + 1)`**: identical semantics;
  the arrow reads better and lets `next()` ignore accidental arguments.
- **No ctx typing/validation**: the engine is deliberately transparent — `ctx` is a
  contract between middlewares, not with the engine.

## Complexity

- One invocation: O(n) dispatch calls, each O(1); promise-chain depth O(n).
- Space: O(n) frames while suspended (inherent to the onion — every layer is waiting).
- `compose` itself: O(n) validation + copy, once.

## What interviewers probe next

- *"Why does `await next()` see downstream errors?"* — `next()` returns the promise
  transitively produced by all downstream middleware; rejection flows through promise
  chaining to the nearest `await`, which rethrows into the local `try/catch`. It's the
  async analogue of an exception unwinding a call stack.
- *"What breaks if a middleware calls `next()` without `await` (fire-and-forget)?"* —
  Upstream after-code runs before downstream finishes, and downstream rejections become
  unhandled. Express tolerates this style (callback-based `next`); Koa's model requires
  awaiting. Good follow-up: how would you *detect* it? (Compare settle order in dev
  mode; koa doesn't.)
- *"How would you add error-handling middleware like Express's 4-arity handlers?"* —
  You don't need it: the onion gives every middleware `try/catch` power over everything
  inside it. Express needs the special arity because its model has no upstream resume.
- *"Where does the double-next bug actually happen in real code?"* — Retry/timeout
  middleware that calls `next()` again on failure. The correct pattern is to compose the
  retried portion into its own handler and call *that* twice — each call is a fresh
  invocation with fresh guard state.
