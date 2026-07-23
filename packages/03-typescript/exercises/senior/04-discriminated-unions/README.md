# 04 — Discriminated Unions

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: discriminated unions, exhaustiveness (`assertNever`), reducers, type guards, generic inference

## Statement

Every screen that fetches data reinvents the same four booleans — `isLoading`,
`isError`, `error`, `data` — and every one of them can represent impossible states:
loading *and* error at once, data present while still loading, an error object left
stale after success. A discriminated union makes the illegal states unrepresentable:
one `status` field decides which other fields exist.

Model the lifecycle of a single async resource as a state machine, and give it a
reducer, a total pattern-matcher, and a settled-state guard.

```ts
type RemoteData<T, E> =
  | { status: 'idle' }
  | { status: 'loading'; startedAt: number }
  | { status: 'success'; data: T; fetchedAt: number }
  | { status: 'failure'; error: E; retries: number }

type RemoteEvent<T, E> =
  | { type: 'FETCH'; startedAt: number }
  | { type: 'RESOLVE'; data: T; fetchedAt: number }
  | { type: 'REJECT'; error: E }
  | { type: 'RESET' }

function reducer<T, E>(state: RemoteData<T, E>, event: RemoteEvent<T, E>): RemoteData<T, E>
function fold<T, E, R>(state: RemoteData<T, E>, handlers: Handlers<T, E, R>): R
function isSettled<T, E>(state: RemoteData<T, E>): state is SuccessState<T> | FailureState<E>
function assertNever(value: never): never
```

## Requirements

1. **`reducer`** applies the transition table below with an **exhaustive `switch`** on
   `event.type`, whose `default` branch calls `assertNever(event)` — so adding an event
   variant later fails to compile until it's handled. Illegal transitions return the
   **same state reference** unchanged (a no-op, not a throw).
2. **Transition table** (rows = current status, columns = event):

   | state \ event | `FETCH`                     | `RESOLVE`                       | `REJECT`                              | `RESET`  |
   | ------------- | --------------------------- | ------------------------------- | ------------------------------------- | -------- |
   | `idle`        | → `loading` (startedAt)     | ignored                         | ignored                               | → `idle` |
   | `loading`     | ignored                     | → `success` (data, fetchedAt)   | → `failure` (error, retries: 0)       | → `idle` |
   | `success`     | → `loading` (refetch)       | → `success` (replace data)      | ignored                               | → `idle` |
   | `failure`     | → `loading` (retry)         | ignored                         | → `failure` (increment retries)       | → `idle` |

   "ignored" = return the input state reference. Note `REJECT` from `failure`
   **increments `retries`**; `REJECT` from `loading` starts `retries` at 0.
3. **`assertNever(value: never): never`** throws an `Error` reporting the unexpected
   value. It is exported. In the reducer it makes the switch exhaustive; at runtime it
   also fires if an unknown event object (types bypassed) reaches the `default`.
4. **`fold`** is a total pattern-matcher taking `{ idle, loading, success, failure }`
   handlers and returning their common `R`. Each handler receives the **narrowed**
   state for its case (`success: (s) => ...` sees `s.data: T`, `failure: (s) => ...`
   sees `s.error: E` and `s.retries: number`; `idle` takes no argument, `loading`
   receives its state). Omitting any handler is a compile error.
5. **`isSettled`** is a type guard narrowing to the `success | failure` union — inside
   an `if (isSettled(state))` branch, `state.status` is `'success' | 'failure'` and the
   settled fields are accessible.

## Edge cases you must handle

- Every cell of the transition table (16 combinations), including all four "ignored"
  no-ops returning the same reference
- `REJECT` while `loading` → `retries: 0`; `REJECT` while `failure` → `retries + 1`
- `RESOLVE` while `success` replaces `data` and `fetchedAt`
- `RESET` from every state → fresh `idle`
- An unknown event object (`{ type: 'BOGUS' }` cast to the event type) → `assertNever`
  throws at runtime
- `fold` over each of the four states routes to the matching handler

## Constraints

- No external libraries, no `any`, no non-null assertions.
- The reducer's exhaustiveness must be enforced by the compiler via `assertNever` —
  not by a runtime-only default.
- Illegal transitions are **no-ops returning the same reference**, never throws and
  never fresh clones (identity is testable).

## Example

```ts
let state: RemoteData<User, string> = { status: 'idle' }
state = reducer(state, { type: 'FETCH', startedAt: 1000 })       // loading
state = reducer(state, { type: 'RESOLVE', data: user, fetchedAt: 1200 }) // success
state = reducer(state, { type: 'REJECT', error: 'stale' })       // ignored — still success

const label = fold(state, {
  idle: () => 'idle',
  loading: (s) => `loading since ${s.startedAt}`,
  success: (s) => `have ${s.data.name}`,   // s.data is User
  failure: (s) => `failed ${s.retries}x`,  // s.retries is number
})
```

## What a senior answer looks like

- Names each member type (`IdleState`, `LoadingState<...>`, …) so guards and handler
  signatures reference them instead of re-spelling shapes
- Reducer nests the switch on `state.status` inside the switch on `event.type` (or vice
  versa) and returns `state` for every ignored cell — the no-op is explicit, not a
  forgotten fall-through
- `assertNever(event)` in the `default` is the single exhaustiveness anchor; adding a
  fifth event type turns that line red
- `fold` handlers are typed off the *narrowed* members so payloads flow without casts;
  the return type `R` is inferred from the handlers' common return
- `isSettled` is a real type predicate (`state is SuccessState<T> | FailureState<E>`),
  reused wherever "do we have a result yet?" is asked
- Can articulate why the same-reference no-op matters (referential-equality checks in
  React/selectors skip re-renders)

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/04-discriminated-unions` — runs the
  runtime tests (`test/discriminated-unions.test.ts`) and the type-level tests
  (`test/discriminated-unions.test-d.ts`); both import your code via the
  `#ex/04-discriminated-unions` alias.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/04-discriminated-unions`
  verifies the reference (the alias flips to `solution/`).
