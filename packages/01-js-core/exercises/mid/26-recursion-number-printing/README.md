# 26 — Recursion: Generating Sequences Without Loops

**Difficulty**: Mid-Senior · **Time box**: 45 min · **Topics**: recursion, loop-free iteration, number-to-words, output building

## Statement

Loops are the obvious tool for generating sequences and formatted output — which is exactly
why this exercise bans them. Forcing recursion where you'd reach for a `for` loop sharpens
the muscle that matters for tree walks, parsers, and divide-and-conquer: **expressing
iteration as "do one thing, then recurse on the rest."**

You'll build three generators. None of them may use a `for`, `while`, or `do…while` loop —
every repetition is a recursive call. (Array methods like `.map`/`.filter` are fine; they're
not loop statements, and none of these solutions need them anyway.)

Implement `range`, `numberToWords`, and `pyramid`.

## Requirements

1. `range(from, to)` — return the inclusive integer array from `from` to `to`, built
   recursively. It works **both directions**: ascending when `from <= to`
   (`range(1, 4) → [1, 2, 3, 4]`) and descending when `from > to`
   (`range(4, 1) → [4, 3, 2, 1]`). `range(n, n) → [n]`. A **non-integer** bound throws a
   `RangeError` — an integer walk would never land on the `from === to` base case and
   would recurse until the stack overflows, so the guard fails fast and loud instead.
2. `numberToWords(n)` — the English words for an integer `n`, built by recursing over
   **thousand-groups**. `0 → "zero"`. Negatives are `"negative "` followed by the words for
   `-n`. Handles values up to at least the billions. Rules:
   - Tens 21–99 are **hyphenated**: `"twenty-one"`, `"forty-two"`, `"ninety-nine"`.
   - **No** `"and"` anywhere (`101 → "one hundred one"`, not `"one hundred and one"`).
   - Words are joined by single spaces, no leading/trailing space.
3. `pyramid(n)` — return an **array of `n` strings** forming a left-aligned number pyramid,
   built recursively. Row `i` (1-indexed) is the digits `1` through `i` concatenated:
   `pyramid(3) → ["1", "12", "123"]`. `pyramid(1) → ["1"]` and `pyramid(0) → []`. Any
   `n <= 0` yields `[]`; a **non-integer** `n` throws a `RangeError` (it would otherwise
   never reach the base case and recurse forever).

## Edge cases you must handle

- `range(n, n)` — a single-element array `[n]`.
- Descending `range` — `from > to` counts down.
- `numberToWords(0)` — exactly `"zero"` (the one case where a zero-group produces a word).
- Teens and tens boundaries — `13 → "thirteen"`, `20 → "twenty"`, `21 → "twenty-one"`,
  `100 → "one hundred"`, `1000 → "one thousand"`.
- Negatives — `numberToWords(-45) → "negative forty-five"`.
- `numberToWords` rejects `2.5`, `NaN`, and `±Infinity` with a `RangeError` (all fail
  `Number.isInteger`). Every scale up to at least a **quadrillion** is spelled, and empty
  interior groups drop out (`2_000_000_005 → "two billion five"`, never a `"thousand"`).
- `range` and `pyramid` reject non-integer inputs with a `RangeError` (`range(1, 2.5)`,
  `pyramid(3.5)`); `pyramid(-3)` → `[]`.
- `pyramid(1)` → `["1"]`; `pyramid(0)` → `[]` (empty).

## Constraints

- No external libraries. Plain modern JS (ESM).
- **Solutions must be recursive, and must not use `for`/`while`/`do…while`.** The tests can't
  detect a loop, but the reference honors the constraint and an interviewer will read for it.
- `numberToWords` recurses over 3-digit thousand-groups (a base "under a thousand" converter,
  then a group combiner) rather than a giant flat switch.
- Do not use `Intl` / `toLocaleString` tricks to sidestep the number-to-words logic.

## Example

```js
range(1, 5)            // [1, 2, 3, 4, 5]
range(5, 1)            // [5, 4, 3, 2, 1]
range(3, 3)            // [3]

numberToWords(0)       // "zero"
numberToWords(42)      // "forty-two"
numberToWords(1234)    // "one thousand two hundred thirty-four"
numberToWords(1000000) // "one million"
numberToWords(-45)     // "negative forty-five"

pyramid(4)             // ["1", "12", "123", "1234"]
pyramid(0)             // []
```

## What a strong answer looks like

- **`range`** picks its step from the sign of `to - from` and recurses on
  `[from, ...range(from ± 1, to)]`, with `from === to` as the single base case — one function
  that handles both directions, no duplicated ascending/descending branches.
- **`numberToWords`** is layered: a leaf converter for `0–999` (itself recursive through the
  hundreds → tens → ones), then a group combiner that peels off `n % 1000`, recurses on
  `Math.floor(n / 1000)`, and tags each non-empty group with its scale (`thousand`,
  `million`, `billion`). Negative and zero are guard clauses at the top.
- The candidate nails the fiddly bits: hyphenation only for 21–99, teens as their own words,
  a dropped group (`1000000 → "one million"`, not `"one thousand thousand"`), and **no**
  `"and"`.
- **`pyramid`** expresses "the pyramid of `n` is the pyramid of `n-1` plus one more row,"
  and each row is itself a recursion (`row(k) = row(k-1) + k`) — recursion nested inside
  recursion, with `n <= 0 → []` and `k === 1 → "1"` as base cases.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/26-recursion-number-printing` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/26-recursion-number-printing` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
