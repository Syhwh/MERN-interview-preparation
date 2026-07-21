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
- **Push leaves individually; never `result.push(...deepFlatten(item))`.** Spreading passes
  every element of the sub-result as a separate argument, which throws past roughly 125k of
  them. Worse, the engine reports it as "Maximum call stack size exceeded" — so a bug about
  *argument count* reads like one about *recursion depth*, and a single flat 200k sub-array
  (nesting depth 1) fails in a way that sends you looking in the wrong place entirely.
- **Cycles throw a `TypeError` instead of running out of stack.** A self-referencing array
  is not deep, it is infinite; letting it run produces "Maximum call stack size exceeded",
  which names neither the function nor the offending input. Detection costs one `Set` and
  turns an undebuggable crash into a message.
- **Cycle detection is path-scoped, not visit-scoped.** Arrays are added on the way down
  and removed on the way back up, so the *same* array used twice as a sibling still
  contributes twice — that is sharing, not a cycle. A global "ever seen" set would be
  simpler and would silently drop legitimate data.
- **`sumNested` includes `±Infinity` but `10-recursion-basics`'s `deepSum` excludes it.**
  Deliberate: two contracts that differ in exactly one clause, so neither can be solved by
  pattern-matching the other. Read the spec, don't copy the neighbour.

## Complexity

- `flattenOnce`: O(n) in the top-level length.
- `deepFlatten` / `sumNested`: O(total elements) time; recursion depth equals nesting depth.
- `countOccurrences`: O(n) with O(1) Map operations.

## What interviewers probe next

- *"Deeply nested input blows the stack — what now?"* — Convert the recursion to an
  explicit stack/iterative loop for pathologically deep arrays. Note the cycle guard does
  **not** help here: it bounds infinite recursion, not legitimate depth. Two different
  problems that produce the same error message.
- *"Why throw on a cycle rather than skip the repeat?"* — Skipping silently returns a
  partial result for input that was never a valid nested array. Throwing makes the caller
  decide. If deduplication is actually wanted, that is a different function.
- *"Why does a plain object mishandle the counting?"* — Key coercion: everything becomes a
  string, merging `1`/`'1'` and losing `NaN`/`-0` distinctions. Map sidesteps all of it.
- *"Should `sumNested` treat `Infinity` as a number?"* — Yes; it is a JavaScript number
  and passes the guard. Input `NaN` values are excluded deliberately, although standard
  arithmetic still produces `NaN` when positive and negative infinity are combined.
