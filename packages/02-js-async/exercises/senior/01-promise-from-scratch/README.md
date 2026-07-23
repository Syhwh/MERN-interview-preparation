# 01 — Promise from Scratch

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: event loop, microtasks, thenables, state machines, Promises/A+

## Statement

Your team maintains an in-house async runtime for an embedded JS environment where the
host's Promise is unreliable. A previous polyfill shipped with a classic bug: handlers
ran *synchronously* when the promise was already settled, so callers observed different
ordering depending on timing ("releasing Zalgo"). You're rebuilding it properly.

Implement a `MyPromise` class that reproduces the core Promise contract: a
settle-once state machine, chainable `.then`, strictly asynchronous handler delivery,
and interop with *any* thenable — not just your own instances.

```js
const p = new MyPromise((resolve, reject) => { /* executor runs synchronously */ })
p.then(onFulfilled, onRejected)  // → a NEW MyPromise
p.catch(onRejected)
p.finally(onFinally)
MyPromise.resolve(value)
MyPromise.reject(reason)
```

You may **not** wrap or delegate to a native Promise for state management (no
`new Promise` inside your implementation). `queueMicrotask` is expected for
scheduling. Your instances are thenables, so the tests `await` them natively.

## Requirements

1. `new MyPromise(executor)` calls `executor(resolve, reject)` synchronously. A
   synchronous throw in the executor rejects the promise (unless it already settled).
2. **Settle-once**: the first `resolve`/`reject` call wins; every later call is
   ignored — including a `reject` after a `resolve`.
3. `.then(onFulfilled, onRejected)` returns a **new** `MyPromise`. A handler's return
   value fulfills the chained promise; a handler's throw rejects it.
4. **Passthrough**: when a handler slot is not a function, the value flows to the next
   fulfillment handler down the chain, and the reason flows to the next rejection
   handler — `p.then().then(v => …)` and `p.then(fn).catch(e => …)` both work.
5. Handlers are **always invoked asynchronously in a microtask** — even when the
   promise is already settled at `.then` time. Synchronous code after `.then` always
   runs before the handler.
6. Multiple `.then` subscribers on the same promise all fire, in registration order.
7. **Thenable adoption**: resolving with (or a handler returning) any object or
   function with a callable `.then` adopts it — recursively, so a thenable that
   resolves with another thenable unwraps fully. Foreign thenables may misbehave
   (call both callbacks, call one twice, throw after calling): first signal wins.
8. Resolving a promise with **itself** rejects it with a `TypeError`.
9. `.catch(fn)` ≡ `.then(undefined, fn)`. `.finally(fn)` calls `fn` with no arguments
   on either outcome and passes the original value/reason through — but if `fn`
   throws (or returns a rejecting thenable), *that* failure wins.
10. Statics: `MyPromise.resolve(value)` returns `MyPromise` instances **unchanged**,
    adopts thenables, wraps plain values. `MyPromise.reject(reason)` always creates a
    new rejected promise (no unwrapping, ever).

## Edge cases you must handle

- Executor calls `resolve` twice, then `reject` — the first `resolve` wins
- `.then` registered on an **already-rejected** promise — rejection handler still runs, asynchronously
- Adoption of a thenable whose `then` **throws** when called → rejection with that error
- Nested thenables: a thenable that resolves with another thenable unwraps to the innermost value
- `resolve(p)` where `p` is the promise itself → rejects with `TypeError`
- `.finally` on a rejected chain: reason passes through, callback still runs
- A throw inside `.finally`'s callback replaces the original value *and* the original reason
- `.then` with non-function arguments (missing, `null`, a string) — passthrough both ways
- A non-function executor (`new MyPromise(null)`) throws a `TypeError` **synchronously**
- Reading the adopted thenable's `.then` **getter** throwing → rejection with that error
- A thenable that throws *after* it already called a callback → the first signal still wins
- `.finally` with a non-function argument passes the value/reason through both ways
- `resolve(pendingThenable)` **locks** the promise: a later `reject()` from the executor
  is a no-op even though the promise has not settled yet

## Constraints

- No external libraries. Plain modern JS (ESM).
- **No native `Promise` for internal state** — no `new Promise`, `Promise.resolve`,
  etc. inside `src/`. `queueMicrotask` is the intended scheduling primitive.
- No `setTimeout` for handler delivery — that's a macrotask; ordering tests will catch it.

## Example

```js
const log = []
const p = new MyPromise((resolve) => resolve(1))
p.then((v) => log.push(`then:${v}`))
log.push('sync')
// microtask boundary…
// log → ['sync', 'then:1']  (handler is async even though p was already settled)

await new MyPromise((resolve) => resolve({ then: (res) => res(42) })) // → 42 (adopted)
```

## What a senior answer looks like

- A three-state machine (`pending`/`fulfilled`/`rejected`) with a subscriber queue that
  settle drains through `queueMicrotask` — no polling, no timers
- Distinguishes the **resolving lock** (first `resolve`/`reject` call wins, even when
  `resolve` received a still-pending thenable) from the settle guard
- Adoption code defends against hostile thenables: `then` accessed once, calls
  guarded by a one-shot flag, `try/catch` around the call
- `.then` derives the chained promise's fate from the handler outcome inside a single
  `try/catch`; non-function handlers become passthrough, not errors
- `.finally` is built **on top of** `.then`, re-throwing the original reason after the
  callback so its own failure can still win
- Can explain *why* synchronous handler delivery is a bug (Zalgo: callers can't write
  code that's correct for both orderings)

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/01-promise-from-scratch` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/01-promise-from-scratch` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
