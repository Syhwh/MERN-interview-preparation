# 03 — Array Methods

**Difficulty**: junior · **Time box**: 20 min · **Topics**: map, filter, reduce, find, immutability

## Statement

`map`, `filter`, `reduce`, and `find` are the four workhorses of everyday JavaScript. Each
expresses a common shape of transform declaratively — *what* you want, not *how* to loop —
and none of them mutate the array they run over. Learning to reach for the right one
instead of writing a `for` loop is a core fluency step.

Implement four tiny transforms, each with exactly one of these methods.

## Signatures

```js
doubled(nums)              // → new array with each number × 2
evens(nums)                // → new array of just the even numbers, in order
sumOf(nums)                // → the sum of all the numbers (empty → 0)
firstMatching(arr, predicate) // → first element where predicate(el) is true, else undefined
```

## Constraints

- **No hand-rolled `for` / `while` loops, and no manual index bookkeeping.** Solve each
  function with a single array method (`map`, `filter`, `reduce`, `find`). This is the
  skill being drilled — the tests treat a loop-based answer as missing the point.
- **Do not mutate the input.** `nums` / `arr` must be unchanged after the call. (The four
  methods above give you this for free — they return new values.)
- `doubled` and `evens` return fresh arrays, including for empty input or when every
  element already matches.
- `sumOf([])` is `0`; `firstMatching` with no match is `undefined`.
- `firstMatching` returns the **element itself** (same reference), not a copy.
- No external libraries. Plain modern JS (ESM).

## Example

```js
doubled([1, 2, 3])                    // → [2, 4, 6]
evens([1, 2, 3, 4, 5, 6])             // → [2, 4, 6]
sumOf([1, 2, 3, 4])                   // → 10
sumOf([])                             // → 0
firstMatching([1, 2, 3, 4], n => n > 2) // → 3
firstMatching([1, 2], n => n > 9)     // → undefined
```

## What NOT to do

- Don't write `for (let i = 0; …)` and push into a new array — use the matching method.
- Don't mutate: no `nums.push(...)`, no editing elements in place.
- Don't hand-roll a running total variable for `sumOf` when `reduce` expresses it.
- Don't return `-1` or `null` from `firstMatching` when nothing matches — return
  `undefined` (that is what `find` does).

## Hints

<details>
<summary>Hint 1 — which method for which shape?</summary>

One output per input → `map`. A subset that passes a test → `filter`. Everything folded
into a single value → `reduce`. The first element that passes a test → `find`.
</details>

<details>
<summary>Hint 2 — reduce needs a seed</summary>

`nums.reduce((total, n) => total + n, 0)`. The `0` is the starting total; it also makes
the empty array return `0` without any special case.
</details>

<details>
<summary>Hint 3 — even numbers and first-match</summary>

`n % 2 === 0` is true for even numbers (including `0` and negatives). `arr.find(predicate)`
returns the first element the predicate accepts, or `undefined` if none do.
</details>

## Feeds

**Feeds**: mid/01-array-transforms

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/03-array-methods` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/03-array-methods` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
