# Solution — Callback composition

## Approach

Four helpers, but really two ideas: a right fold (`compose`) and a recursive
`next()`-chain (`runSteps` / `applyMiddleware`), plus a one-line latch (`once`).

- **`compose`** is a right fold. Iterating the (defensively copied) array from the
  last index down to the first, feeding each result into the previous function,
  gives `f(g(h(x)))` — the rightmost function sees the input first. An empty array
  never enters the loop, so it returns its argument unchanged: the identity.
- **`runSteps`** drives a recursive `dispatch(i)` that runs `steps[i]` and hands it a
  `next` closure equal to `dispatch(i + 1)`. Because `next()` is the *only* path
  forward, a step that returns without calling it simply never schedules the
  successor — short-circuiting falls out of the control flow, no flag needed. It
  threads one `ctx` through every step and returns it.
- **`applyMiddleware`** is the same `dispatch(i)` shape wrapped in a factory. The
  recursion point *is* each middleware's `next()`: whatever a middleware writes
  before calling `next()` runs on the way in, whatever it writes after runs as the
  recursion unwinds — that unwinding is the onion (before-next outside-in,
  after-next inside-out). Skipping `next()` stops the descent while every already-
  entered middleware still finishes its after-code.
- **`once`** closes over a `called` boolean: first call flips it and delegates to
  `fn`, every later call throws before touching `fn`.

## Key decisions & tradeoffs

- **`runSteps` and `applyMiddleware` share one dispatch shape.** They are kept as
  separate functions (not one delegating to the other) so each teaches a distinct
  emphasis — `runSteps` the short-circuit, `applyMiddleware` the onion + a reusable
  factory — but the point a strong candidate names out loud is that short-circuit
  and onion are the *same* mechanism seen from two angles.
- **Eager vs. immediate validation.** `compose` and `applyMiddleware` are factories,
  so they validate and throw synchronously at build time (a mis-built stack is a
  programming error that should fail before the first run) and take a **defensive
  copy** of the input array so a later `push`/`splice` can't mutate a built runner.
  `runSteps` is one-shot, so it validates at its own call and needs no copy.
- **Error *type* is deliberate.** Bad input everywhere is a `TypeError`. The `once`
  call-twice violation is a plain `Error` — a *runtime* rule broken, not a bad
  argument. That split is exactly senior/07's: `TypeError` for a non-array/non-fn
  stack, `Error('next() called multiple times')` for the double-`next` guard.
- **Everything is synchronous.** No promise normalizes return values, no `try/catch`
  turns a throw into a rejection — those are precisely the jobs senior/07 adds when
  the same chain goes async.

## Complexity

`compose` and both chain runners are O(n) in the number of steps, O(1) extra space
beyond the call stack (the chain recurses to depth n). Nothing is buffered; `ctx`
is threaded by reference. `once` is O(1).

## What interviewers probe next

- **"How would this go async?"** Make `next` return a promise and `await` it; wrap
  each call in `Promise.resolve(...)` so plain-value returns and synchronous throws
  both normalize; then a middleware can `await next()` and `try/catch` around it.
  That is senior/07 — this exercise is deliberately the sync rung below.
- **"Why guard double-`next` at all?"** In the async onion, calling `next()` twice
  runs the downstream stack twice against one `ctx` — double writes, double side
  effects. `once` is the local taste; senior/07 hoists the guard to per-invocation
  state (`lastCalled`) so the whole stack is protected and concurrent runs don't
  trip each other.
- **"Why the defensive copy?"** A built runner captured against a live array would
  change behavior if the caller later mutated that array — a spooky-action bug.
  Copying at build time makes the runner a stable value.
- **"Is `compose` left- or right-associative?"** Right-to-left (rightmost first), the
  math convention and what Redux/Ramda use; naming the direction and the identity
  base case unprompted is the signal.
