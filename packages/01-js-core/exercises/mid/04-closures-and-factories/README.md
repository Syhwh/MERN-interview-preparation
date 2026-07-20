# 04 — Closures and Factories

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: closures, factory functions, encapsulated state

## Statement

Closures are how JavaScript hides state without a class. This exercise is three small
factories that each return an object with methods over some private, encapsulated value —
the pattern behind counters, feature toggles, and run-once initializers throughout real
codebases.

Implement three factory functions. Each call must produce a **fully independent**
instance — no shared module-level state.

## Requirements

1. `createCounter(start = 0, step = 1)` → `{ inc, dec, reset, value }`
   - `inc()` adds `step`, returns the new value.
   - `dec()` subtracts `step`, returns the new value.
   - `reset()` sets the value back to `start`, returns it.
   - `value()` returns the current value.
2. `once(fn)` → a wrapper that invokes `fn` only on its **first** call, caching that
   result and returning it on every subsequent call. Later calls ignore their arguments.
   The first call forwards its arguments and `this` to `fn`.
3. `createToggle(initial = false)` → `{ toggle, value, set }`
   - `toggle()` flips the boolean, returns the new value.
   - `value()` returns the current boolean.
   - `set(v)` coerces `v` to a boolean (`Boolean(v)`), stores it, returns it.

## Edge cases you must handle

- Two instances from the same factory do **not** share state.
- `once` returns the cached first result even when that result is `undefined`, and still
  only calls `fn` once no matter what later arguments are passed.
- `createCounter().reset()` returns to `start`, not to `0`, when `start` is non-zero.
- `createToggle().set` coerces truthy/falsy values (`set(1)` → `true`, `set('')` → `false`).

### Defined behavior for tricky inputs (pinned)

- **`createCounter`** honors any numeric `step`, including **negative** and **decimal**
  steps (`createCounter(0, -1).inc()` → `-1`; `createCounter(0, 0.5).inc()` → `0.5`). Every
  mutator returns the new value, and `value()` always agrees with the last mutator.
- **`once`** caches by a `called` flag, so an `undefined` first result is memoized (no
  re-run). When `fn` returns an object, the **identical reference** is returned on every
  later call. All arguments — not just the first — are forwarded to `fn` on the first call,
  along with `this`; later calls ignore their arguments and receiver. The flag is set
  **before** `fn` runs, which gives two consequences worth knowing: an `fn` that calls its
  own wrapper does not recurse (the inner call returns the not-yet-assigned result), and a
  first call that **throws** is not retried — the error propagates once, then later calls
  return `undefined`. "Exactly one attempt" is the contract; see SOLUTION.md for the
  rethrow and retry alternatives.
- **`createCounter`** with `step: 0` makes `inc`/`dec` no-ops that still report the current
  value.
- **`createToggle`** coerces both its `initial` argument and every `set(v)` argument through
  `Boolean(...)`: `set(1)` / `set('anything')` / `set([])` → `true`; `set(0)` / `set('')` /
  `set(null)` / `set(NaN)` → `false`. `createToggle(1).value()` → `true`.

## Constraints

- No external libraries. Plain modern JS (ESM).
- No shared module-level mutable state — each factory call owns its own closure.

## Example

```js
const c = createCounter(10, 5)
c.inc()      // 15
c.inc()      // 20
c.dec()      // 15
c.reset()    // 10
c.value()    // 10

let calls = 0
const init = once(() => { calls++; return 'ready' })
init()       // 'ready'  (calls === 1)
init('x')    // 'ready'  (calls still 1, arg ignored)

const t = createToggle()
t.value()    // false
t.toggle()   // true
t.set(0)     // false
```

## What a strong answer looks like

- State lives in a single closed-over variable per factory; methods are the only way to
  touch it (true encapsulation, no leaked field).
- `once` caches with a `called` flag rather than checking whether the cached value is
  `undefined` — so a legitimately-`undefined` first result is still memoized.
- `once` uses `fn.apply(this, args)` so `this` and arguments are forwarded on the first
  call.
- `set` funnels through `Boolean(v)` rather than an `if`/`else` returning literals.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/04-closures-and-factories` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/04-closures-and-factories` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
