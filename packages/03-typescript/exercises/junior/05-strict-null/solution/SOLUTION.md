# Solution notes — Strict Null Handling

## Approach

- **`safeUpper`** — `return s?.toUpperCase() ?? ''`. The optional chain yields
  `string | undefined`; `?? ''` collapses the `undefined` case to the default. One
  expression, no branching, no `!`.
- **`orDefault`** — `return x ?? fallback`. `??` substitutes only on `null`/`undefined`, so
  the inferred return type is `T` and falsy-but-present values pass through untouched.
- **`pluck`** — `return obj[key]`. Under `noUncheckedIndexedAccess` the read is already
  `T | undefined`; the return type just reflects reality. No presence check, no assertion.

## Key decisions & tradeoffs

- **`??` over `||`** — the defining difference: `||` defaults on every falsy value, `??`
  only on nullish. `orDefault(0, 99)` must return `0`; `0 || 99` would wrongly give `99`.
  Choosing `??` is the whole lesson. The same reasoning makes `?? ''` correct in
  `safeUpper` — though there the only falsy input is `undefined`, so it happens to coincide.
- **Returning `T | undefined` instead of asserting** — `obj[key]!` would hand the caller a
  `T` that can be `undefined` at runtime, reintroducing the exact bug
  `noUncheckedIndexedAccess` exists to prevent. Propagating the `undefined` pushes the
  decision to the caller, where the context to handle "missing" actually lives.
- **Optional param vs `| undefined` param** — `s?: string` lets callers omit the argument
  entirely *and* pass `undefined`; a required `s: string | undefined` would force them to
  pass something. `safeUpper()` needing to work is why the parameter is optional.

## What interviewers probe next

- *"`?.` vs `&&` guards?"* — `a?.b` is `undefined`-safe and reads cleaner than
  `a && a.b`; it also stops at `null`/`undefined` specifically rather than any falsy value.
- *"When is `!` acceptable?"* — Rarely: only when you have knowledge the compiler provably
  can't (e.g. a value set by a framework before your code runs), and even then a runtime
  check or a type guard is usually better. In this exercise it is never needed.
- *"What does `noUncheckedIndexedAccess` change?"* — Index reads become `T | undefined`,
  surfacing the missing-key case at compile time. `pluck` and mid/07's `safeGet` are the
  same idea; the honest signature is the fix.
