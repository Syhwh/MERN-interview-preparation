# Solution notes — Promise from Scratch

## Approach

Four separable pieces:

1. **State machine** — private `#state`/`#result` plus a `#subscribers` array of
   settlement reactions. `#settle` guards on `PENDING`, records the outcome, and
   drains subscribers through `queueMicrotask` (FIFO, so registration order is
   preserved). Nothing else in the class mutates state.

2. **Resolving lock vs settle guard** — the executor's `resolve`/`reject` share a
   one-shot `called` flag that is *separate* from `#settle`'s pending check. The
   distinction matters for one case: `resolve(stillPendingThenable)` locks the
   promise's fate immediately even though it settles later — a subsequent `reject()`
   from the executor must be a no-op. The settle guard alone can't express that,
   because the state is still `PENDING` while adoption is in flight.

3. **Resolution procedure** (`#resolve`) — the Promises/A+ unwrapping algorithm:
   self-resolution → `TypeError`; objects/functions get `.then` read **once** (a
   throwing getter rejects), and if it's callable the thenable is adopted with a
   one-shot `adopted` flag guarding double-calls, call-then-throw, and both-callbacks
   misbehavior. Adoption recurses through `#resolve`, so nested thenables unwrap
   fully. Everything else fulfills as a plain value.

4. **`then` builds chains** — it returns a new `MyPromise` whose executor captures
   `resolve`/`reject` and enqueues a reaction: pick the handler for the settled state,
   passthrough when it isn't a function (`resolve(value)` / `reject(reason)` — this is
   what makes `.catch` chains work), otherwise `resolve(handler(result))` inside
   `try/catch`. The reaction is *always* delivered via microtask — pushed to
   `#subscribers` when pending, `queueMicrotask`'d directly when already settled.

`catch` and `finally` are thin layers over `then`. `finally` wraps the callback's
result in `MyPromise.resolve(...)` before re-emitting the original value (or
re-throwing the original reason) — so the callback's own throw or rejecting thenable
wins, and an async cleanup delays the chain, exactly like native `finally`.

## Key decisions & tradeoffs

- **`queueMicrotask` over `setTimeout`**: handlers must run at microtask timing —
  `setTimeout` is a macrotask and would let I/O and timers interleave between a
  settle and its reactions, which breaks `await`-heavy code that assumes promise
  jobs drain before timers.
- **One microtask per reaction** (loop of `queueMicrotask`) rather than one microtask
  running all reactions: matches native behavior, and a throwing handler can't
  starve later subscribers.
- **`then` accessed exactly once** in adoption: a getter can return a different
  function on each read (or throw on the second read) — spec-compliant
  implementations cache it, and interviewers who know Promises/A+ §2.3.3.1 look
  for this.
- **`static reject` never unwraps** — asymmetry with `resolve` is deliberate and
  native: a rejection reason is opaque payload, even if it's itself a promise.
- **Instances are awaitable for free**: `await` only requires a callable `.then`;
  the native machinery adopts `MyPromise` like any thenable. No `Symbol.toStringTag`
  or species tricks needed.

## Complexity

- `then`/`catch`/`finally`: O(1) per call; settle is O(#subscribers).
- Space: O(#pending subscribers) per promise; subscriber array is released on settle.
- Adoption depth is O(nesting) recursive — a pathologically deep thenable chain
  recurses per level (native implementations flatten iteratively; fine at interview scale).

## What interviewers probe next

- *"Why must handlers be asynchronous even when the promise is already settled?"* —
  Otherwise the same `.then` call sometimes runs its callback synchronously and
  sometimes later (Zalgo): callers can't order code after `.then` reliably, and
  reentrancy bugs appear (handler runs while the caller's stack is mid-mutation).
- *"Where would `async`/`await` interop break?"* — It doesn't: `await` adopts any
  thenable. But `MyPromise.resolve(nativePromise)` treats the native promise as a
  foreign thenable and re-wraps, costing an extra microtask tick per hop.
- *"How would you add unhandled-rejection tracking?"* — Mark a promise "handled" when
  `then` attaches a rejection path; on settle-rejected, schedule a check (microtask or
  timer) that reports if still unhandled — that's why native ordering of
  `unhandledrejection` is host-defined.
- *"What does `resolve` called with a promise that later rejects do?"* — The outer
  promise is locked (resolved) but not settled; it eventually rejects with the inner
  reason. "Resolved" ≠ "fulfilled" — the vocabulary distinction is a senior signal.
