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
- **`maxBy` with a `NaN` projection.** Every comparison against `NaN` is false, so a naive
  `value > best` lets a *leading* `NaN` pin itself as the max — the answer then depends on
  input order. All-`NaN` falls back to the first element.
- **`countBy` keys that collide with `Object.prototype`.** `countBy(users, u => u.role)`
  where a role is `'constructor'` or `'__proto__'` must still produce a numeric tally.
- `pluck` / `sortByKey` on a key some objects are missing (value is `undefined`).
- **`sortByKey` must stay transitive.** `undefined < x` and `undefined > x` are both false,
  so a comparator that only asks those two questions reports "equal to everything" and
  breaks its own ordering contract — `sort` may then leave the array arbitrarily jumbled,
  not merely put the `undefined`s in an odd spot. Same trap for `NaN`.
- `sortByKey` is **stable**: equal keys keep their original relative order.
- `sortByKey` does not mutate the input array.

### Defined behavior for tricky inputs (pinned)

- **`sumBy`** projects with `fn` and adds the results as-is. If `fn` ever returns `NaN`,
  the sum is `NaN` (no silent skipping); it never coerces strings.
- **`maxBy`** compares projections with `>`, so a `NaN` projection **never wins** —
  including when it arrives **first**. Because `>` is false against `NaN` in both
  directions, an incumbent `NaN` needs an explicit rule to be displaced by the first real
  value; without one the result depends on input order. If **every** projection is `NaN`,
  the first element is returned. A single-element array returns that element. Ties always
  keep the **first** element.
- **`countBy`** keys are exactly `String(fn(element))`: `true`→`'true'`, `false`→`'false'`,
  `null`→`'null'`, `undefined`→`'undefined'`, `1.5`→`'1.5'`, `NaN`→`'NaN'`, and any object
  →`'[object Object]'`. **Any** string is a legal key, including `'constructor'`,
  `'toString'`, and `'__proto__'`; each must yield a plain numeric tally. The public return
  value is a plain object (`Object.getPrototypeOf(result) === Object.prototype`) carrying
  only its own tallies — how you accumulate internally (a `Map`, an `Object.create(null)`,
  or `defineProperty`) is a deliberate candidate choice, and the evaluator scores the
  reasoning.
- **`pluck`** yields `undefined` for any element missing `key`; it always returns a **new**
  array (never the input).
- **`sortByKey`** compares keys with `<` / `>`, but only after partitioning out the values
  those operators cannot order: `undefined` (missing key) and `NaN`. Those **sink to the
  end in both `'asc'` and `'desc'`** — `NULLS LAST`, matching SQL and
  `Array.prototype.sort`'s own handling of `undefined`; direction reorders *values*, and
  absence is not a value. Unordered elements keep their original relative order among
  themselves. Elements with equal keys likewise keep their original order. `'desc'` flips
  the comparator **sign**; it must not be implemented as sort-then-`reverse`, which would
  scramble equal-key runs.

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

- Reaches for `reduce` for `sumBy` instead of hand-rolled index loops.
- `maxBy` tracks the best element in one pass — no `sort` just to grab the max — and calls
  the projection exactly once per element.
- `countBy` does not accumulate with `counts[key] = (counts[key] ?? 0) + 1` on a plain
  `{}`: that reads through the prototype chain, and `??` does not save you — an inherited
  `constructor` is a function, not nullish, so the tally becomes
  `"function Object() { … }1"`. A `'__proto__'` key is lost outright to the inherited
  setter. A `Map`, an `Object.create(null)`, or `defineProperty` all fix it; naming the
  hazard matters more than which one you pick.
- `sortByKey` copies first (`[...arr]` or `slice`) so the caller's array is untouched, and
  relies on `Array.prototype.sort`'s guaranteed stability rather than reinventing it.
- Partitions unordered values (`undefined`, `NaN`) out of the comparison **before** the
  `<`/`>` questions, and does **not** apply the direction sign to that branch — otherwise
  `'desc'` floats the missing keys to the top.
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
