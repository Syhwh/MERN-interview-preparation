# 24 — Recursion: Counting at Any Depth

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: recursion, tree traversal, SameValueZero, base cases

## Statement

You ingest arbitrarily-shaped JSON — config trees, API payloads, nested settings — and
you constantly need to answer questions about what's *in there*, regardless of how deeply
it's buried. The values live inside a mix of arrays and plain objects, nested to any depth,
and you can't assume a fixed schema.

Write three tree-walking utilities. Each one is naturally **recursive**: a container's
answer is built by combining the answers for its children, and the recursion stops at
non-container (leaf) values. A "container" here is an **array** or a **plain object**
(prototype `Object.prototype` or `null`). Everything else — numbers, strings, `null`,
functions, `Date`s, `Map`s — is a **leaf**.

Implement `countDeep`, `countOccurrences`, and `maxDepth`.

## Requirements

1. `countDeep(nested, predicate)` — walk `nested` and return how many **leaf** values
   satisfy `predicate(value)`. Recurse into arrays (elements) and plain objects (their
   values); apply `predicate` only to leaves, never to the containers themselves. If
   `nested` is itself a leaf, the answer is `predicate(nested) ? 1 : 0`.
2. `countOccurrences(nested, target)` — return how many leaf values **equal** `target`
   anywhere in the structure, using **SameValueZero** equality (so `NaN` matches `NaN`,
   and `+0` matches `-0`).
3. `maxDepth(nested)` — the maximum nesting depth. A leaf has depth `0`. A container's
   depth is `1 + ` the maximum depth of its children; an **empty** container has depth `1`.

## Edge cases you must handle

- An empty container (`[]` or `{}`) — `countDeep`/`countOccurrences` return `0`; `maxDepth` returns `1`.
- A flat (leaf) input — `maxDepth(anything non-container)` is `0`.
- Mixed arrays **and** objects nested within each other.
- `null` leaves — `null` is a leaf, never traversed, and only counted if it matches.
- `NaN` as the `target` — `countOccurrences(x, NaN)` counts every `NaN` leaf.

## Constraints

- No external libraries. Plain modern JS (ESM).
- **Solutions must be recursive** — the whole point is multi-branch tree recursion, not a
  manual stack or `JSON.stringify` scan.
- Do not mutate the input.
- Treat only arrays and plain objects as containers; class instances (`Date`, `Map`, etc.)
  are leaves and are not traversed.

## Example

```js
countDeep([1, [2, [3, 4]], 5], (x) => x > 2)          // 3   → 3, 4, 5
countDeep({ a: 1, b: { c: 2, d: [3] } }, Number.isInteger) // 3

countOccurrences([1, [1, { x: 1, y: 2 }]], 1)         // 3
countOccurrences([NaN, [NaN, 0]], NaN)                // 2

maxDepth(42)                                          // 0
maxDepth([1, 2, 3])                                   // 1
maxDepth({ a: { b: { c: 1 } } })                      // 3
maxDepth([])                                          // 1
```

## What a strong answer looks like

- **Tree recursion**: one base case (leaf) and one recursive case that maps over children
  and **sums / maxes** their results — no special-casing arrays vs objects beyond how you
  read their children.
- A single `isContainer` predicate (array or plain-object) that keeps `null`, `Date`, and
  class instances on the leaf side — the candidate can explain why `typeof x === 'object'`
  alone is a trap (`null`, arrays, boxed types).
- `countOccurrences` reuses the `countDeep` engine with a **SameValueZero** predicate
  rather than duplicating the walk — and the candidate knows `===` mis-handles `NaN`.
- `maxDepth` combines children with `1 + Math.max(0, ...childDepths)` so the empty-container
  case falls out of the `Math.max(0)` floor instead of needing a separate branch.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/24-recursion-counting` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/24-recursion-counting` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
