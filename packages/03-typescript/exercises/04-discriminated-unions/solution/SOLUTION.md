# Solution notes — Discriminated Unions

## Approach

The union is the design: a single `status` discriminant decides which other fields
exist, so `{ status: 'idle', data: ... }` cannot be typed at all. Each member gets a
named interface (`IdleState`, `LoadingState`, `SuccessState<T>`, `FailureState<E>`) so
the guard, the fold handlers, and the tests reference one shape instead of re-spelling it.

- **`reducer`** switches on `event.type`, and inside each case decides by
  `state.status`. Every "ignored" cell `return state` — the *same reference*, not a
  clone — so a React selector or `useMemo` comparing by identity skips the re-render.
  The `default` branch is `return assertNever(event)`: while all four event types are
  handled, `event` is narrowed to `never` there and it compiles; add a fifth event and
  that line is the compile error that reminds you to extend the table.
- **`fold`** switches on `state.status` and hands each branch its narrowed member.
  Because `Handlers<T, E, R>` names every case as a required property, dropping one is
  a compile error, and `R` is inferred from the handlers' common return type. Its own
  `default: assertNever(state)` keeps it exhaustive too.
- **`isSettled`** is a genuine type predicate
  (`state is SuccessState<T> | FailureState<E>`) — a boolean-returning function would
  type-check but wouldn't narrow, so callers would still see the full union.
- **`assertNever(value: never)`** throws with the offending value stringified. Its
  parameter type is the exhaustiveness contract; the throw is the runtime safety net
  for when types are bypassed (`as unknown as ...`).

## Key decisions & tradeoffs

- **Switch on the event first, status second** (vs a nested `state.status` outer
  switch) — the table reads column-by-column, and the exhaustiveness anchor naturally
  lands on `event.type`, which is the axis most likely to grow. Either nesting works;
  what matters is that *one* switch has the `assertNever` default.
- **Same-reference no-ops** are a deliberate, tested contract. Returning a fresh
  `{ ...state }` for ignored transitions would silently defeat identity-based
  memoization — a classic "why does this re-render" bug. `toBe` in the suite locks it in.
- **`REJECT` semantics split by source state** — from `loading` it's the first failure
  (`retries: 0`); from `failure` it's a repeat (`retries + 1`). Encoding the retry
  counter in the state (rather than a side channel) keeps the machine self-contained.
- **`fold` over a `switch`-with-`assertNever` vs an object lookup** — the object-map
  form (`return handlers[state.status](state as never)`) is terser but needs a cast to
  reconcile the per-key parameter types; the explicit switch narrows cleanly with zero
  casts, which is the standard this repo holds to.
- **Named member interfaces vs inline object types** — naming them costs four
  declarations but pays off at every guard and handler signature and makes
  `isSettled`'s predicate readable.

## Complexity

All operations are O(1): a discriminant switch and an object construction. No copying
beyond the single new state object each legal transition produces.

## What interviewers probe next

- *"Why `assertNever` instead of a plain `default: throw`?"* — The `never` parameter
  makes exhaustiveness a **compile-time** guarantee. A runtime-only default passes CI
  green while silently ignoring a newly added event; `assertNever` turns that into a
  build failure at the exact call site.
- *"Why return the same reference for ignored transitions?"* — Referential equality is
  how React/Redux selectors and `React.memo` decide whether to re-render. A no-op that
  clones state triggers spurious renders; identity preservation is a real perf contract.
- *"How would you add optimistic updates or a `stale` flag?"* — Add a member
  (`{ status: 'success'; data: T; fetchedAt: number; stale?: true }`) or a new event;
  the `assertNever` anchors force every switch to acknowledge it. That's the union's
  payoff — the compiler enumerates the work.
- *"Could `fold` be point-free / curried for reuse across states?"* — Yes:
  `foldWith(handlers) => (state) => R` factors the handlers out for a fixed view. Same
  exhaustiveness guarantees, handy when the same rendering is applied to many states.
- *"What stops an illegal state from being constructed elsewhere?"* — Nothing but the
  types; there's no runtime brand. If untrusted callers build states, validate at the
  boundary (a parser returning `RemoteData<T, E>`) — see exercise 05.
