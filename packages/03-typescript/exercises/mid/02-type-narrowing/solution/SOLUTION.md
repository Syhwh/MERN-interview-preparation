# Solution notes — Type Narrowing

## Approach

- **`isString` / `isNumber`** — a `typeof` check plus an `x is T` return predicate.
  The predicate is the whole point: a plain `boolean` return wouldn't narrow anything
  at the call site.
- **`isDefined`** — `x !== null && x !== undefined`, predicate `x is NonNullable<T>`.
  `NonNullable<T>` removes exactly `null | undefined` and nothing else, so falsy-but-
  present values survive.
- **`assertNever`** — takes `never`, throws. The signature does the work: it is only
  callable where the compiler has narrowed the argument to `never`.
- **`describe`** — guard on `string`, then `number`; the remaining type is `Date`, so
  the final `return` needs no further check.

## Key decisions & tradeoffs

- **`NonNullable<T>` over hand-writing `Exclude<T, null | undefined>`** — same result,
  but the built-in reads as intent. It also means `isDefined` composes cleanly with
  `Array.prototype.filter`, which special-cases guard predicates to narrow the result.
- **Reaching `Date` by elimination** — after the two guards, adding `if (x instanceof
  Date)` would be dead code: the type is already `Date`. Trusting the narrowing keeps
  the function honest about what the compiler knows.
- **`assertNever` throws rather than returns** — the return type is `never`, so it must
  not complete normally. Throwing turns a "can't happen" into a loud runtime failure
  if an unexpected value ever slips past the type system (e.g. bad data at a boundary).

## Complexity

- Every function is O(1) except `describe('...')` reading `.length`, which is O(1).

## What interviewers probe next

- *"What does `x is NonNullable<T>` buy you over returning `boolean`?"* — The predicate
  lets the compiler narrow `x` in the caller's truthy branch; a `boolean` return leaves
  the caller with the original wide type.
- *"How does `assertNever` catch a missing case at compile time?"* — A complete switch
  leaves `never` in `default`; an incomplete one leaves the unhandled member, which is
  not assignable to `never`, so the call errors — surfacing the gap the moment you add
  a variant.
- *"Should `isNumber` reject `NaN`?"* — `typeof NaN === 'number'`, so this guard admits
  it. If the domain treats `NaN` as invalid, add `&& !Number.isNaN(x)` — but that's a
  domain choice, not a typing one, and worth calling out rather than silently baking in.
