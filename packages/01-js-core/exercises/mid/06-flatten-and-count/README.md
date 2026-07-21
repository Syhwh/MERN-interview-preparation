# 06 — Flatten & Count

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: recursion, arrays, Map, SameValueZero equality

## Statement

Nested data shows up constantly — a tree of comment threads, a tag list of tag lists, a
grab-bag of numeric readings buried inside grouping arrays. This exercise is the small
set of tools for taming that: flatten it, tally it, and sum it, each with the right
equality and type rules.

Implement four pure functions over arrays.

## Requirements

1. `flattenOnce(arr)` — returns a new array flattened by exactly **one** level. Array
   elements are spread once; non-array elements are kept as-is.
2. `deepFlatten(arr)` — returns a new array with **all** nesting removed, to arbitrary
   depth, via recursion. Only actual arrays are descended into; every non-array value is
   a leaf.
3. `countOccurrences(arr)` — returns a `Map` from each distinct value to the number of
   times it appears. Equality is **SameValueZero**, so `NaN` counts group together and
   `+0`/`-0` are the same key.
4. `sumNested(arr)` — returns the sum of every **number** found anywhere in an
   arbitrarily nested array. Non-numbers (strings, booleans, `null`, objects) are
   ignored, and `NaN` is ignored too (only real numeric values contribute).

`deepFlatten` and `sumNested` both throw a `TypeError` on a circular input rather than
recursing until the call stack is exhausted.

## Edge cases you must handle

- Empty arrays for every function.
- Mixed-type contents (numbers alongside strings, booleans, objects, `null`).
- Deep nesting several levels down (`deepFlatten`, `sumNested`).
- `flattenOnce` **drops holes** (it follows `Array.prototype.flat` semantics, which
  removes empty slots).
- `deepFlatten` descends into **arrays only** — a plain object is a leaf, kept verbatim
  by reference.
- `countOccurrences` collapses all `NaN` occurrences into a single Map entry, treats
  `+0`/`-0` as one key, keys objects by **reference identity**, and preserves first-seen
  key order.
- `sumNested` skips non-numbers, array holes, **and `NaN` inputs**, so an input `NaN`
  cannot poison an otherwise numeric total. `±Infinity`, however, **are** numbers and do
  contribute: one infinity determines the corresponding infinite total, while combining
  `Infinity` and `-Infinity` follows standard arithmetic and produces `NaN`.
  Note this differs deliberately from `10-recursion-basics`'s `deepSum`, which sums
  **finite** numbers only and ignores `±Infinity`. Two contracts, so you have to read them.
- **Circular references throw a `TypeError`**, they do not recurse until the stack dies.
  `deepFlatten` and `sumNested` must detect a cycle — direct (`a` contains `a`) or
  indirect (`a` → `b` → `a`) — and fail with a message naming the problem.
  "Maximum call stack size exceeded" tells the caller nothing about which input was bad.
- **Cycle detection tracks the current path, not every array ever visited.** The *same*
  array appearing twice as a sibling is legitimate sharing, not a cycle:
  `deepFlatten([shared, shared])` → both copies of its contents.
- **A large sub-array must not break the recursion.** `result.push(...deepFlatten(item))`
  passes every element as a separate argument and throws past roughly 125k of them — and
  reports it as "Maximum call stack size exceeded" even when the nesting is one level
  deep. Push in a loop (or concatenate) instead of spreading.

## Constraints

- No external libraries. Plain modern JS (ESM).
- `deepFlatten` and `sumNested` must recurse — no reliance on a single `flat(Infinity)`
  call to do the whole job.
- Inputs are treated as read-only.

## Example

```js
flattenOnce([1, [2, 3], [[4]]])        // [1, 2, 3, [4]]
deepFlatten([1, [2, [3, [4]]]])        // [1, 2, 3, 4]

countOccurrences(['a', 'b', 'a'])      // Map { 'a' => 2, 'b' => 1 }
countOccurrences([NaN, NaN, 1])        // Map { NaN => 2, 1 => 1 }

sumNested([1, [2, 'x', [3]], null])    // 6
sumNested([1, [NaN, 'nope'], 2])       // 3
```

## What a strong answer looks like

- `flattenOnce` reaches for `Array.prototype.flat()` (or a `reduce` with a spread) and
  knows `flat` defaults to depth 1.
- `deepFlatten` and `sumNested` are clean recursions with an `Array.isArray` check as the
  recurse/leaf branch — no depth counters, no manual stacks unless justified.
- Uses a `Map` (not a plain object) for `countOccurrences` precisely because Map keys use
  SameValueZero and preserve value identity (`NaN`, numbers vs strings) instead of
  coercing everything to a string.
- `sumNested` filters with `typeof x === 'number' && !Number.isNaN(x)` so a stray `NaN`
  can't poison the total.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/06-flatten-and-count` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/06-flatten-and-count` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
