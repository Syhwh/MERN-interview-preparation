# Solution notes — Array Methods

## Approach

Each transform is one array method — no loops, no manual index bookkeeping, no mutation:

- `doubled` → `map`: transform every element, same length out.
- `evens` → `filter`: keep the elements matching a predicate, in order.
- `sumOf` → `reduce`: fold the list into one value, seeded with `0` (which also makes the
  empty array return `0` for free).
- `firstMatching` → `find`: return the first matching element, or `undefined`.

## Key decisions

- **Match the method to the shape of the answer.** "One output per input" is `map`; "a
  subset" is `filter`; "a single accumulated value" is `reduce`; "the first hit" is `find`.
  Picking the right one is the skill this exercise teaches.
- **These methods are non-mutating by construction.** `map`, `filter`, and `reduce` never
  touch the source array; they return new values. That is exactly why they are preferred
  over a hand-rolled `for` loop that pushes into (or edits) an array.
- **Seed `reduce` with `0`.** The initial value both fixes the type and defines the
  empty-array result, so no special case is needed.
- **`find` returns the element, not a copy.** Callers get the real reference and can act
  on it directly.

## What interviewers probe next

- *"When would you use `reduce` over `map`/`filter`?"* — When the result is not itself a
  list of the same length — a sum, a lookup object, a max. If `map` or `filter` express it,
  they read more clearly than `reduce`.
- *"Does `map` change the original array?"* — No. All four here return new values; the
  source is untouched. That is the immutability win over a `for` loop.
- *"What does `find` return when nothing matches?"* — `undefined`. (`findIndex` returns
  `-1`; `filter` returns `[]`.)
