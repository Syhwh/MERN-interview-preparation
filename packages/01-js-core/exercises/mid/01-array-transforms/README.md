# 01 — Array Transforms

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: arrays, higher-order functions, immutability, stable sort

## Statement

Every codebase grows its own little library of array helpers — the small, sharp tools
you reach for a dozen times a day to summarize and reshape lists of records. This
exercise is that toolkit: a handful of transforms over arrays of objects that a
data-heavy UI or reporting layer leans on constantly.

Implement five pure functions. None of them may mutate their input.

## Requirements

1. `sumBy(arr, fn)` — returns the sum of `fn(element)` across `arr`. Empty array → `0`.
2. `maxBy(arr, fn)` — returns the **element** whose `fn(element)` is largest. On a tie,
   return the **first** such element. Empty array → `undefined`.
3. `countBy(arr, fn)` — returns a **plain object** mapping each `String(fn(element))` to
   how many elements produced it.
4. `pluck(arr, key)` — returns a new array of `element[key]` for each element.
5. `sortByKey(arr, key, dir = 'asc')` — returns a **new**, **stably** sorted array,
   ordered by `element[key]`. `dir` is `'asc'` or `'desc'`. The input is never mutated.

## Edge cases you must handle

- Empty arrays for every function (`sumBy` → `0`, `maxBy` → `undefined`, `countBy` → `{}`).
- `maxBy` ties resolve to the first element.
- `pluck` / `sortByKey` on a key some objects are missing (value is `undefined`).
- `sortByKey` is **stable**: equal keys keep their original relative order.
- `sortByKey` does not mutate the input array.

### Defined behavior for tricky inputs (pinned)

- **`sumBy`** projects with `fn` and adds the results as-is. If `fn` ever returns `NaN`,
  the sum is `NaN` (no silent skipping); it never coerces strings.
- **`maxBy`** compares projections with `>`, so a `NaN` projection **never wins**. If the
  best-so-far is `NaN` (e.g. the first element projects to `NaN`) it is only displaced by a
  later element whose projection compares greater — which `NaN` never does. A single-element
  array returns that element. Ties always keep the **first** element.
- **`countBy`** keys are exactly `String(fn(element))`: `true`→`'true'`, `false`→`'false'`,
  `null`→`'null'`, `undefined`→`'undefined'`, `1.5`→`'1.5'`, `NaN`→`'NaN'`, and any object
  →`'[object Object]'`. Whether the returned map is a plain `{}` or an `Object.create(null)`
  is a deliberate candidate choice (both are accepted; the evaluator scores the reasoning).
- **`pluck`** yields `undefined` for any element missing `key`; it always returns a **new**
  array (never the input).
- **`sortByKey`** compares keys with `<` / `>`. Two elements whose keys are mutually
  non-`<`/`>` (equal keys, or `undefined` keys) compare equal and keep their original order
  — in **both** `'asc'` and `'desc'`. `'desc'` flips the comparator **sign**; it must not be
  implemented as sort-then-`reverse`, which would scramble equal-key runs.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Pure functions only — inputs must be treated as read-only.

## Example

```js
const people = [
  { name: 'Ada', age: 36 },
  { name: 'Grace', age: 45 },
  { name: 'Alan', age: 41 },
]

sumBy(people, (p) => p.age)          // 122
maxBy(people, (p) => p.age)          // { name: 'Grace', age: 45 }
countBy(people, (p) => p.age > 40)   // { false: 1, true: 2 }
pluck(people, 'name')                // ['Ada', 'Grace', 'Alan']
sortByKey(people, 'age', 'desc')     // Grace, Alan, Ada (new array)
```

## What a strong answer looks like

- Reaches for `reduce` for `sumBy`/`countBy` instead of hand-rolled index loops.
- `maxBy` tracks the best element in one pass — no `sort` just to grab the max.
- `sortByKey` copies first (`[...arr]` or `slice`) so the caller's array is untouched, and
  relies on `Array.prototype.sort`'s guaranteed stability rather than reinventing it.
- Uses a comparator that handles `desc` by flipping sign, not by sorting-then-reversing
  (reverse breaks stability).
- Chooses `Object.create(null)` or a plain `{}` deliberately for `countBy` and knows why.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/01-array-transforms` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/01-array-transforms` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
