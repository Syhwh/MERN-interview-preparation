# Solution notes — Currying & Partial Application

## Approach

`curry` reads the target arity from `fn.length` and uses a recursive `collect` closure
that carries an immutable array of gathered arguments. Each call that still falls short
of the arity returns a new function which, when called, produces a **fresh** `collect`
over `[...gathered, ...next]`. The moment `gathered.length >= arity`, it invokes
`fn(...gathered)` and returns the result.

`partial` and `partialRight` are two-line closures built on rest/spread. `partial`
splices preset args in front (`fn(...preset, ...later)`); `partialRight` appends them at
the end (`fn(...later, ...preset)`).

## Key decisions & tradeoffs

- **Immutable accumulator.** `collect` never mutates `gathered` — it spreads into a new
  array each step. That is what keeps two applications of the same curried function from
  clobbering each other's partial args (`curried(1)` and `curried(10)` stay independent).
- **`>=` not `===` on the arity check.** Supplying more than `arity` arguments (all at
  once or in a final group) still resolves — the surplus is forwarded to `fn`, which
  ignores anything past its declared parameters. This avoids an infinite-collect bug and
  matches how JS functions naturally drop extra args.
- **Spread over `bind`.** `Function.prototype.bind` also front-binds args, but it fixes
  `this` and reads awkwardly for the right-binding mirror. Explicit spread makes both
  directions symmetric and obvious.

## Complexity

- `curry`: O(n) argument copies across the chain, where n is the total arg count — each
  step spreads the accumulator. For the small arities currying is used with, negligible.
- `partial` / `partialRight`: O(preset + later) per call, one spread each.

## What interviewers probe next

- *"What if `fn` has a rest parameter or default values?"* — `fn.length` counts only
  parameters before the first default/rest, so the effective arity may be lower than
  expected. Currying variadic functions needs an explicit arity argument.
- *"How would you support placeholders (`_`) in `partial`?"* — Store a sentinel in the
  preset array and, at call time, fill placeholders from `later` left to right before
  appending the remainder. Common in Lodash-style APIs.
- *"Does `this` survive?"* — These closures use arrow functions, so they don't forward a
  dynamic `this`. For method currying you'd switch to `function` + `apply`.
