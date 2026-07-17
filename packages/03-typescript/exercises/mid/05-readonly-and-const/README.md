# 05 — Readonly and Const

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: `readonly` arrays, `Readonly<T>`, `Object.freeze`, `const` type parameters, tuples

## Statement

`readonly` is how you say "I won't change this" and have the compiler hold you to it.
Write helpers that consume and produce read-only data, and a tuple factory that keeps
literal types instead of widening them.

```ts
function sum(nums: readonly number[]): number
function asReadonly<T>(x: T): Readonly<T>
function asTuple<const T extends readonly unknown[]>(...elements: T): T
```

## Requirements

1. **`sum`** takes `readonly number[]` and returns their total. Accepting `readonly`
   means it also accepts a mutable array, while guaranteeing it won't mutate the input.
2. **`asReadonly`** returns `x` as `Readonly<T>` and freezes it, so property writes fail
   both at compile time (the type) and at runtime (the freeze).
3. **`asTuple`** returns its arguments as a fixed-length **readonly** tuple with each
   element's literal type preserved: `asTuple(1, 'a', true)` is `readonly [1, 'a', true]`,
   not `(number | string | boolean)[]`.

## Edge cases you must handle

- `sum([])` → `0`
- `asReadonly` on an object makes it `Object.isFrozen` and throws on write in strict mode
- `asTuple()` with no arguments → an empty tuple

## Constraints

- No external libraries. Strict TS must pass.
- Do not mutate `sum`'s input.
- `asTuple` must preserve literal element types without the caller writing `as const`.

## Example

```ts
sum([1, 2, 3]) // 6
const frozen = asReadonly({ a: 1 })
// frozen.a = 2 // ✗ does not compile, and throws at runtime

const t = asTuple(1, 'a', true) // readonly [1, 'a', true]
// t.push(4) // ✗ readonly tuple has no push
```

## What a strong answer looks like

- Uses `readonly number[]` for read-only inputs and can explain the assignability
  direction (a mutable array is assignable to a readonly parameter, not vice versa)
- Returns `Object.freeze(x)` and knows it already yields `Readonly<T>` — no cast, and
  real runtime immutability rather than a type-only promise
- Reaches for the `const` type-parameter modifier so callers get literal tuples without
  sprinkling `as const` at every call site
- Understands the difference between a compile-time `readonly` view and an actually
  frozen object — and when each is enough

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/05-readonly-and-const`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/05-readonly-and-const`
