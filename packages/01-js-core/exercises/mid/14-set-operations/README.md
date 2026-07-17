# 14 — Set Operations

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: Set, SameValueZero, membership, dedupe, order preservation

## Statement

Set algebra shows up constantly in real code — which permissions did the user gain or
lose, which tags are shared between two records, which ids are new since the last sync.
Doing it with nested array scans is O(n·m) and easy to get wrong; a `Set` makes membership
O(1) and the intent obvious.

Implement the standard set operations as plain functions. Every function accepts **arrays
or `Set`s** (in any combination) and returns a plain **array** (except `isSubset`, which
returns a boolean). Results preserve first-seen order.

## Requirements

1. `union(a, b)` — every element in `a` or `b`, de-duplicated, `a`'s order first then
   `b`'s new elements.
2. `intersection(a, b)` — elements present in both, in `a`'s order, de-duplicated.
3. `difference(a, b)` — elements in `a` but not in `b`, in `a`'s order, de-duplicated.
4. `symmetricDifference(a, b)` — elements in exactly one of the two: `a`-only (in `a`'s
   order) followed by `b`-only (in `b`'s order).
5. `isSubset(a, b)` — `true` if every element of `a` is in `b`.
6. `dedupe(arr)` — the input with duplicates removed, first-seen order preserved.

## Edge cases you must handle

- Empty inputs on every operation (empty ∪, ∩, ∖ behave correctly; `isSubset([], x)` is
  `true`).
- Mixed input types: `union([1, 2], new Set([2, 3]))` works.
- `SameValueZero` equality: `NaN` de-dupes against `NaN`; `+0` and `-0` are the same.
- Object identity: two distinct objects with identical shape are **different** members
  and both survive.
- Order is preserved (first-seen) in every result.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Membership checks must be O(1) via `Set` — no `Array.prototype.includes` in a loop.
- Never mutate the inputs; always return a new array.

## Example

```js
union([1, 2, 2], [2, 3])              // [1, 2, 3]
intersection([1, 2, 3], new Set([2])) // [2]
difference([1, 2, 3], [2])            // [1, 3]
symmetricDifference([1, 2], [2, 3])   // [1, 3]
isSubset([1, 2], [1, 2, 3])           // true
dedupe([1, 1, NaN, NaN, 2])           // [1, NaN, 2]
```

## What a strong answer looks like

- Normalizes each input to a `Set` once for membership tests, then filters the *other*
  side to keep order — never nested-loops with `includes` (that's O(n·m)).
- Leans on `Set`'s built-in `SameValueZero` semantics for `NaN` and `±0` instead of
  special-casing them.
- Builds `symmetricDifference` by composing `difference` both ways, not by re-deriving it.
- Returns arrays (not `Set`s) as specified, and treats inputs as read-only.
- Knows object members are compared by reference, so structurally-equal objects stay
  distinct.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/14-set-operations` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/14-set-operations` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
