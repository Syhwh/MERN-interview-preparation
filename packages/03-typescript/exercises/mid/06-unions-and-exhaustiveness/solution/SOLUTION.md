# Solution notes — Unions and Exhaustiveness

## Approach

Switch on the `kind` discriminant. Each `case` narrows `s` to exactly one member of the
union, so `s.r`, `s.side`, `s.base`/`s.height` are all typed and present — no optional
chaining, no cast. The `default` branch calls `assertNever(s)`; reaching it means the
switch was complete, so `s` is `never` there.

## Key decisions & tradeoffs

- **`assertNever` in `default` over `return 0`** — a silent default hides the one thing
  the union is supposed to catch: an unhandled variant. With `assertNever`, adding a
  `Shape` member without a matching `case` narrows the `default` scrutinee to that
  member instead of `never`, and the call fails to type-check. The compiler becomes the
  reviewer that notices the missing case.
- **Discriminated union over a flat optional-field bag** — modeling shapes as
  `{ kind: string; r?: number; side?: number; base?: number; height?: number }` makes
  illegal states representable (a circle with a `side`, a square with no `side`). The
  tagged union makes each variant carry exactly its own fields, so narrowing on `kind`
  is both safe and complete.
- **Narrowing over casts** — inside `case 'circle'`, `s` is the circle variant; reading
  `s.r` needs no `(s as ...).r`. Casts here would throw away the safety the union exists
  to provide.

## Complexity

- `area` is O(1): a tag comparison and one arithmetic expression.

## What interviewers probe next

- *"How does `assertNever` enforce exhaustiveness?"* — In `default`, TypeScript computes
  the residual type after all handled cases. If every variant is handled, that's `never`,
  which `assertNever` accepts. A missing variant leaves a non-`never` type that isn't
  assignable to `never`, so the call errors.
- *"Why not `default: throw new Error('unknown')`?"* — That's a runtime check only; the
  compiler wouldn't flag a missing case at build time. `assertNever(s: never)` moves the
  detection to compile time while still throwing if bad data appears at runtime.
- *"What does `noFallthroughCasesInSwitch` add here?"* — Each `case` returns, so
  fallthrough isn't a concern, but the flag guarantees a forgotten `return`/`break`
  can't silently merge two cases.
