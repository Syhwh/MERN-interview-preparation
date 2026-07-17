# Solution notes — Readonly and Const

## Approach

- **`sum`** — `nums.reduce((t, n) => t + n, 0)`. The `readonly` parameter is a promise
  and a constraint: the body can read but not push/splice, and callers can pass either a
  mutable or a readonly array.
- **`asReadonly`** — `Object.freeze(x)`. The built-in overload of `Object.freeze` already
  returns `Readonly<T>`, so the type follows for free and the object is genuinely
  immutable at runtime.
- **`asTuple`** — a rest parameter typed `T extends readonly unknown[]` with the `const`
  modifier. `const` makes inference pick the narrowest type — literals, and a readonly
  tuple — as if the caller had written `as const`.

## Key decisions & tradeoffs

- **`readonly number[]` on the parameter** — costs nothing (a mutable array is assignable
  to it) and documents intent. The assignability is one-directional: you can't pass a
  `readonly number[]` where a mutable `number[]` is required, which is exactly the
  guarantee that prevents accidental mutation of shared data.
- **`Object.freeze` vs a type-only cast** — `x as Readonly<T>` would satisfy the compiler
  but leave the object writable at runtime; anyone holding the original reference could
  still mutate it. Freezing closes that gap. Tradeoff: freeze is shallow — nested objects
  stay mutable — which is worth stating explicitly.
- **`const` type parameter over asking callers to write `as const`** — pushes the
  literal-preservation into the helper so every call site benefits without ceremony. The
  alternative (widening to `(number | string)[]`) throws away the per-position types that
  make a tuple useful.

## Complexity

- `sum` is O(n); `asReadonly` and `asTuple` are O(1) (freeze is shallow).

## What interviewers probe next

- *"Does `asReadonly` deep-freeze?"* — No; `Object.freeze` is one level deep. A nested
  object remains mutable. Deep immutability needs a recursive freeze (and a
  `DeepReadonly` type), which is a deliberate, heavier choice.
- *"Why does `sum` accept `readonly number[]` rather than `number[]`?"* — It only reads,
  so the widest safe input is the readonly one; requiring `number[]` would needlessly
  reject readonly callers and imply a right to mutate that the function doesn't use.
- *"What does the `const` modifier actually change?"* — It flips inference from "widen to
  the general type" to "keep the literal, readonly form", so `asTuple(1, 2)` is
  `readonly [1, 2]` instead of `number[]` — no `as const` needed at the call.
