# 06 — Function & Array Types

**Difficulty**: junior · **Time box**: 30 min · **Topics**: function type aliases, array types, tuple types, generics-by-use, immutability

## Statement

Functions and arrays have types too. A **function type alias** names a call signature so it
can be reused (`Comparator<T>` instead of spelling `(a: T, b: T) => number` everywhere). An
**array type** (`T[]`) says "any number of `T`s"; a **tuple type** (`[number, number]`) says
"exactly these, in this order." And a function can be **generic** so its element types are
inferred from the arguments rather than fixed.

Write a `map`-like `transform`, a `Comparator<T>` alias plus a `sortWith` that consumes it,
and a `minMax` that returns a two-element tuple.

Implement:

```ts
type Comparator<T> = (a: T, b: T) => number
function transform<A, B>(arr: readonly A[], fn: (a: A) => B): B[]
function sortWith<T>(arr: readonly T[], cmp: Comparator<T>): T[]
function minMax(nums: readonly number[]): [number, number]
```

## Requirements

1. **`Comparator<T>`** is the function type alias `(a: T, b: T) => number` — negative if
   `a` sorts before `b`, positive if after, `0` if equal.
2. **`transform`** applies `fn` to each element and returns a **new** `B[]`. `A` and `B`
   are inferred from the call, so `transform([1, 2], (n) => n > 0)` yields `boolean[]`
   without any annotations.
3. **`sortWith`** returns a sorted **copy** of `arr`; the input array is not mutated
   (`Array.prototype.sort` mutates in place, so copy first).
4. **`minMax`** returns the tuple `[min, max]`. The type is `[number, number]`, not
   `number[]`, so `const [lo, hi] = minMax(xs)` is fully typed. Throw a `RangeError` on an
   empty array (no minimum or maximum exists).

## Constraints

- No external libraries. Strict TS must pass.
- No `any` — `transform` and `sortWith` are generic so their types flow through.
- `minMax` must return the exact tuple type `[number, number]`, not `number[]`.
- `transform` and `sortWith` must not mutate their input arrays.

## Example

```ts
transform([1, 2, 3], (n) => n * 2)        // [2, 4, 6]  : number[]
transform([1, 2, 3], (n) => `#${n}`)      // ['#1','#2','#3'] : string[]

const byLength: Comparator<string> = (a, b) => a.length - b.length
sortWith(['ccc', 'a', 'bb'], byLength)    // ['a', 'bb', 'ccc']

minMax([3, 1, 4, 1, 5])                   // [1, 5]
const [lo, hi] = minMax([3, 1, 4])        // lo: number, hi: number
minMax([])                                // throws RangeError
```

## What NOT to do

- **Don't mutate the input** in `sortWith`: `arr.sort(cmp)` sorts the caller's array in
  place. Copy with `[...arr]` (or `arr.slice()`) and sort the copy.
- **Don't type `minMax` as `number[]`** — that loses the "exactly two" guarantee and lets
  `const [a, b, c] = minMax(xs)` compile with a bogus third element.
- **Don't reach for `any`** on the generics — annotate `transform` as `<A, B>` and let the
  compiler infer `B` from `fn`'s return; `any` throws away every downstream type.

**Feeds**: mid/04-function-types (function type aliases `Callback`/`EventHandler`,
overloads, generic callbacks).

<details>
<summary>Hint 1 — a function type alias is just a named signature</summary>

`type Comparator<T> = (a: T, b: T) => number` gives a name to a call signature. Anywhere a
`Comparator<T>` is expected, you can pass an arrow like `(a, b) => a - b` and its
parameters are typed `T` automatically — no annotations on the arrow needed.
</details>

<details>
<summary>Hint 2 — let the generics infer</summary>

Write `transform<A, B>(arr: readonly A[], fn: (a: A) => B): B[]` and build the result by
pushing `fn(item)` into a `B[]`. At the call site you *don't* pass `<A, B>` — TypeScript
reads `A` from the array and `B` from what the callback returns.
</details>

<details>
<summary>Hint 3 — tuple vs array return</summary>

Returning `[Math.min(...nums), Math.max(...nums)]` with the return type annotated
`[number, number]` produces a tuple: a fixed two-element type where index `0` and index `1`
are both `number` and there is no index `2`. That is what makes `const [lo, hi] = ...`
destructure cleanly.
</details>

## Run

- `pnpm vitest run packages/03-typescript/exercises/junior/06-function-and-array-types`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/junior/06-function-and-array-types`
