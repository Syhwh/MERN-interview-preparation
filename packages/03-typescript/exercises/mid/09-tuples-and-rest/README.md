# 09 — Tuples and Rest

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: tuples, rest parameters, variadic generics, basic `infer`

## Statement

Tuples are fixed-shape arrays the compiler tracks position by position; rest parameters
and rest elements are how you spread and gather them. Implement a few array/tuple
helpers plus two type-level accessors that read a tuple's head and tail.

```ts
type Head<T extends readonly unknown[]> // first element type
type Tail<T extends readonly unknown[]> // the rest, as a tuple

function zip<A, B>(a: readonly A[], b: readonly B[]): [A, B][]
function sum(...nums: number[]): number
function head<T>(arr: readonly T[]): T | undefined
function tail<T>(arr: readonly T[]): T[]
```

## Requirements

1. **`zip`** pairs elements by index and **stops at the shorter length**, so no pair
   ever contains a hole. `zip([1,2,3], ['a','b'])` is `[[1,'a'],[2,'b']]`.
2. **`sum`** gathers a variadic `number[]` via a rest parameter and totals it.
3. **`head` / `tail`** operate on arrays: `head` returns the first element or
   `undefined`; `tail` returns a **fresh** array of the remaining elements.
4. **`Head<T>` / `Tail<T>`** are type-level: `Head<[1,2,3]>` is `1`, `Tail<[1,2,3]>` is
   `[2,3]`. Use a single conditional with `infer` — no recursion needed. `Head<[]>` is
   `never`; `Tail<[]>` is `[]`.

## Edge cases you must handle

- `zip` with unequal lengths → truncated to the shorter one
- `zip` with any empty array → `[]`
- `sum()` → `0`
- `head([])` → `undefined`; `tail([])` → `[]`
- `tail` never mutates its input

## Constraints

- No external libraries. Strict TS must pass.
- `tail` must return a new array (`slice`), never the input.
- `Head`/`Tail` are single-level conditional types — no recursive tuple walking.

## Example

```ts
zip([1, 2], ['a', 'b']) // [[1, 'a'], [2, 'b']] : [number, string][]
sum(1, 2, 3) // 6
head([10, 20]) // 10 : number | undefined
tail([10, 20, 30]) // [20, 30]

type H = Head<[1, 2, 3]> // 1
type T = Tail<[1, 2, 3]> // [2, 3]
```

## What a strong answer looks like

- Bounds `zip` by `Math.min(a.length, b.length)` so a mismatch truncates cleanly rather
  than pairing a real value with `undefined`
- Uses a rest parameter for `sum` and knows it arrives as a real `number[]` (idiomatic
  over reading `arguments`)
- Writes `Head`/`Tail` with one `infer` in a tuple pattern and can read the pattern
  aloud: `[infer H, ...unknown[]]` and `[unknown, ...infer Rest]`
- Keeps `tail` non-mutating with `slice`, and lets `noUncheckedIndexedAccess` type
  `head` as `T | undefined` instead of asserting

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/09-tuples-and-rest`
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/09-tuples-and-rest`
