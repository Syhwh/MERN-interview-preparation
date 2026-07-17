# Solution notes — Flatten & Count

## Approach

- `flattenOnce` delegates to `Array.prototype.flat()`, whose default depth is exactly 1 —
  it spreads one level and leaves anything deeper as a nested array.
- `deepFlatten` recurses: for each element, if it is an array, splice in the flattened
  result; otherwise push it as a leaf. `Array.isArray` is the recurse-vs-leaf test.
- `countOccurrences` accumulates into a `Map`. Map keys use SameValueZero equality, which
  is exactly the grouping we want: `NaN` collapses to one key, `+0`/`-0` share a key, and
  `1` stays distinct from `'1'`.
- `sumNested` mirrors `deepFlatten`'s recursion but folds numbers into a running total,
  guarding each leaf with `typeof item === 'number' && !Number.isNaN(item)` so non-numbers
  and `NaN` are skipped.

## Key decisions & tradeoffs

- **Map over plain object for counting.** A plain object stringifies keys — `1` and `'1'`
  collide, `NaN` becomes `'NaN'`, objects become `'[object Object]'`. `Map` preserves the
  original values and gives SameValueZero for free, which the contract requires.
- **Explicit `Number.isNaN` guard in `sumNested`.** Adding a single `NaN` would poison the
  entire sum to `NaN`. Filtering it (and every non-number) keeps the result a real number,
  which is the documented behavior.
- **Recursion over `flat(Infinity)`.** `deepFlatten` could be `arr.flat(Infinity)`, but the
  explicit recursion is the thing being assessed and generalizes to `sumNested`, where no
  built-in does the numeric fold for you.

## Complexity

- `flattenOnce`: O(n) in the top-level length.
- `deepFlatten` / `sumNested`: O(total elements) time; recursion depth equals nesting depth.
- `countOccurrences`: O(n) with O(1) Map operations.

## What interviewers probe next

- *"Deeply nested input blows the stack — what now?"* — Convert the recursion to an
  explicit stack/iterative loop for pathologically deep arrays. Fine to name as the
  hardened variant.
- *"Why does a plain object mishandle the counting?"* — Key coercion: everything becomes a
  string, merging `1`/`'1'` and losing `NaN`/`-0` distinctions. Map sidesteps all of it.
- *"Should `sumNested` treat `Infinity` as a number?"* — Yes; it is a real number and
  passes the guard. Only `NaN` is excluded, deliberately, to keep totals meaningful.
