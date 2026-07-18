# 16 — Iterators and Symbols

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: `Symbol.iterator`, the iteration protocol, lazy evaluation, for-of, spread

## Statement

The iteration protocol is the contract behind `for...of`, spread (`[...x]`),
destructuring, and `Array.from`: an object is *iterable* if it has a `[Symbol.iterator]()`
method returning an *iterator* (an object with `next()` producing `{ value, done }`).
Implement it yourself and your custom types plug into every language construct that
consumes sequences — laziness included.

Build a lazy `NumberRange` and two helpers that work on **any** iterable.

## Requirements

1. `class NumberRange` — `new NumberRange(start, end, step = 1)` represents the numbers
   `start, start + step, start + 2·step, …` that are **strictly less than** `end`
   (`end` is exclusive). It implements `[Symbol.iterator]()` so it works in `for...of`,
   spread, destructuring, and `Array.from`. Iteration is **lazy** — it does not
   materialize an array internally.
   - **`step` must be non-zero**: `step === 0` throws a `RangeError` at construction (a
     zero step would iterate forever). `step` may be fractional (`0.25`).
   - A **negative `step`** counts *downward*, still with an exclusive `end`
     (`new NumberRange(5, 0, -1)` → `5, 4, 3, 2, 1`).
2. `take(iterable, n)` — consumes at most the first `n` values of any iterable and returns
   them as an array. It must stop after `n` values without consuming the rest (so it works
   on effectively-infinite iterables).
3. `toArray(iterable)` — returns all values of any iterable as an array.

## Edge cases you must handle

- `NumberRange` works in **both** `for...of` and spread (`[...range]`).
- An empty range (`start >= end` with positive step) yields nothing.
- `step > 1` skips correctly (`new NumberRange(0, 10, 3)` → `0, 3, 6, 9`).
- `take` on an effectively-infinite range (`new NumberRange(0, 1e9)`) returns exactly `n`
  values and stops — it does not hang or allocate a billion entries.
- `take(iterable, 0)` (or any `n <= 0`) returns `[]`; `take` with `n` larger than the
  sequence returns the whole sequence.
- `new NumberRange(0, 5, 0)` throws a `RangeError`; a negative step iterates downward.
- A `NumberRange` is re-iterable: iterating it twice yields the same values both times.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Implement the iteration protocol directly (`[Symbol.iterator]`) — a generator method is
  the idiomatic way and is allowed.
- `take` must be lazy: never fully drain an iterable it only needs `n` items from.

## Example

```js
const r = new NumberRange(0, 10, 3)
[...r]                    // [0, 3, 6, 9]
Array.from(r)            // [0, 3, 6, 9]
for (const n of r) { /* 0, 3, 6, 9 */ }

take(new NumberRange(0, 1e9), 5)  // [0, 1, 2, 3, 4]  (stops early)
toArray(new NumberRange(1, 4))    // [1, 2, 3]
take('hello', 3)                  // ['h', 'e', 'l']
```

## What a strong answer looks like

- Implements `[Symbol.iterator]` as a **generator method** (`*[Symbol.iterator]()`), so a
  fresh iterator is produced on each call and the range is re-iterable.
- Keeps iteration lazy — `NumberRange` stores only `start`/`end`/`step`, computing values
  on demand, so an enormous `end` costs nothing until consumed.
- Writes `take` against the raw iterator (or a `for...of` with `break`) so it stops after
  `n` and never touches the tail of an infinite source.
- Reuses the protocol: `toArray` is just `[...iterable]` / `Array.from`, and both helpers
  accept strings, `Set`s, generators — anything iterable — not just `NumberRange`.
- Knows the difference between an *iterable* (has `[Symbol.iterator]`) and an *iterator*
  (has `next`).

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/16-iterators-and-symbols` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/16-iterators-and-symbols` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
