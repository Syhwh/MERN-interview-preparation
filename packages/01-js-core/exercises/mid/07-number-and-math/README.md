# 07 — Number & Math Helpers

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: numbers, floating point, ranges, boundaries

## Statement

Numeric glue code shows up everywhere: pinning a slider value into bounds, rounding a
price for display, checking whether a timestamp falls inside a window, averaging a set
of readings, generating a sequence of ticks. Each is a one-liner *if* you get the
boundary and floating-point details right — and those details are exactly what a review
catches.

Implement five pure functions.

## Requirements

1. `clamp(n, min, max)` — returns `n` constrained to the inclusive range `[min, max]`.
2. `roundTo(n, decimals)` — rounds `n` to `decimals` decimal places. Uses standard
   `Math.round(n * 10**decimals) / 10**decimals`. Because of IEEE-754, some "half" cases
   don't round the way decimal intuition expects — see the caveat below.
3. `inRange(n, start, end)` — **half-open**: returns `true` iff `start <= n < end`.
4. `average(arr)` — the arithmetic mean of `arr`. An **empty array returns `NaN`**.
5. `range(start, end, step = 1)` — an array of numbers from `start` up to (but **not
   including**) `end`. Direction is inferred: if `start < end` it counts up, if
   `start > end` it counts down. `step` is a positive magnitude. `start === end` → `[]`.

## Edge cases you must handle

- Negative bounds and values (`clamp(-5, -3, 3) === -3`); `n` exactly at a boundary
  returns that boundary (inclusive range).
- Floating-point rounding: `roundTo(1.005, 2)` returns `1` — **not** `1.01` — because
  `1.005` is actually stored as `1.00499999…`. This is expected; the tests assert it.
- `roundTo` rounds halves **toward +Infinity** (it uses `Math.round`), so `roundTo(2.5, 0)`
  is `3` but `roundTo(-2.5, 0)` is `-2` (not `-3`). A **negative** `decimals` rounds to
  tens/hundreds: `roundTo(12345, -2)` → `12300`.
- `inRange` is half-open: the lower bound is included, the upper excluded, and an empty
  interval (`start === end`) contains nothing.
- `average([])` returns `NaN`; a `NaN` or `Infinity` element propagates into the mean.
- Descending `range` (`range(5, 0)` → `[5, 4, 3, 2, 1]`).
- A `step` that doesn't divide the span evenly stops **before** crossing `end`
  (`range(0, 10, 3)` → `[0, 3, 6, 9]`). `step` is used as a **magnitude** (a negative
  step behaves like its absolute value), and a **zero** step throws a `RangeError`, even
  when `start === end`. Fractional steps use ordinary IEEE-754 arithmetic, so generated
  values may expose representations such as `0.30000000000000004`.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Pure functions — no mutation of inputs, no shared state.

## Example

```js
clamp(12, 0, 10)        // 10
clamp(-5, -3, 3)        // -3
roundTo(3.14159, 2)     // 3.14
roundTo(1.005, 2)       // 1    (IEEE-754 — see caveat)
inRange(5, 0, 10)       // true
inRange(10, 0, 10)      // false (half-open)
average([2, 4, 6])      // 4
range(0, 5)             // [0, 1, 2, 3, 4]
range(5, 0)             // [5, 4, 3, 2, 1]
range(0, 10, 3)         // [0, 3, 6, 9]
```

## What a strong answer looks like

- `clamp` is `Math.min(max, Math.max(min, n))` — no branchy `if` ladder.
- `roundTo` scales, rounds, unscales, and the author can *explain* the `1.005` result
  rather than being surprised by it in review.
- `inRange` respects the half-open interval deliberately (`<` on the high end), matching
  how slice/window ranges compose without overlap.
- `average` returns `NaN` for the empty case honestly instead of `0` — an empty mean is
  undefined, and `0` would be a silent lie.
- `range` infers direction and uses the `step` magnitude, guarding against a `0` step so
  it can never loop forever.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/07-number-and-math` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/07-number-and-math` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
