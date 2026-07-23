# 08 — Array Toolkit

**Difficulty**: Mid–Senior · **Time box**: 60 min · **Topics**: iteration protocols, SameValueZero, sparse arrays, Map/Set, input immutability

## Statement

Your team is cutting its lodash dependency, and four utilities show up in nearly
every module: flatten, group, dedupe, and chunk. They look trivial — which is exactly
why hand-rolled versions keep shipping subtle bugs: `indexOf`-based dedupe that goes
quadratic *and* loses `NaN`, groupers that collapse distinct object keys through
string coercion, flatteners that mutate their input or turn sparse-array holes into
`undefined` entries.

Implement the four utilities with the semantics below — no libraries, originals never
mutated, and key comparison done the way `Map` and `Set` do it (**SameValueZero**:
`NaN` equals `NaN`, objects by reference identity).

```js
flattenDepth(arr, depth = 1)   // arrays only, native-flat() hole semantics
groupBy(items, keyFn)          // → Map, first-seen key order
uniqueBy(items, keyFn)         // first occurrence wins, O(n)
chunk(items, size)             // any iterable → fixed-size chunks
```

## Requirements

1. `flattenDepth(arr, depth = 1)` returns a new array, flattening **only arrays** —
   other iterables (Sets, strings…) are values, not levels. Holes in sparse arrays
   are skipped at every level, exactly like native `flat()` — so `depth: 0` returns
   a dense shallow copy. `depth: Infinity` fully flattens. The input (including
   nested arrays) is never mutated. Non-array input throws `TypeError`.
2. `groupBy(items, keyFn)` returns a **`Map`** of key → array of items (in encounter
   order). Keys compare by **SameValueZero** — `NaN` keys land in one group; two
   structurally identical objects are two different keys; the same reference is one.
   Map iteration order is **first-seen key order**.
3. `uniqueBy(items, keyFn)` returns a new array keeping the **first** occurrence per
   key, SameValueZero comparison, in **O(n)** — one `keyFn` call per item, no
   scanning of previously seen items.
4. `chunk(items, size)` works on **any iterable** (arrays, generators, Sets),
   returning an array of arrays of `size` elements; the last chunk may be shorter.
   A `size` that is not a positive integer (`0`, negative, fractional, `NaN`) throws
   `RangeError` — **before** consuming anything from the iterable.
5. Sparse-array holes are skipped by `flattenDepth` and `groupBy`/`uniqueBy`
   (`keyFn` never sees a hole). `chunk` consumes via the iteration protocol, which
   has no holes by construction.

## Edge cases you must handle

- `flattenDepth` — `depth: 0` returns a fresh, dense shallow copy (nested arrays shared by reference, holes dropped — native `flat(0)` semantics)
- `flattenDepth` — empty arrays and arrays of empty arrays, at any depth
- `flattenDepth` — sparse holes skipped at the top level *and* inside nested arrays
- `flattenDepth` — Sets and strings inside the array pass through intact (only arrays flatten)
- `flattenDepth` — input and nested arrays are not mutated
- `flattenDepth` — non-array input → `TypeError`
- `groupBy` — `NaN` keys group together (SameValueZero)
- `groupBy`/`uniqueBy` — `-0` and `+0` are the **same** key (SameValueZero); keys are
  **not** string-coerced, so `1` and `'1'` (and `true`/`'true'`) are distinct keys —
  the tell-tale of a plain-object-as-dictionary implementation
- `groupBy` — object keys by identity: two `{ id: 1 }` literals are two groups
- `groupBy` — sparse input: `keyFn` is never called for holes
- `groupBy` — empty input → empty `Map`
- `uniqueBy` — `NaN` keys dedupe; `keyFn` called exactly once per item
- `uniqueBy` — input array untouched
- `chunk` — `size` larger than the input → one short chunk; empty input → `[]`
- `chunk` — `0`, negative, fractional, and `NaN` sizes → `RangeError`
- `chunk` — generator source works, and an invalid `size` throws before the generator is pulled

## Constraints

- No external libraries, no `Array.prototype.flat` for `flattenDepth` (that's the
  point of the exercise). Everything else in the standard library is fair game —
  reaching for `Map`/`Set` here is expected, not cheating.
- `groupBy`/`uniqueBy`/`chunk` must be O(n) over the input (single pass, O(1)
  per-item key handling).
- Inputs are never mutated.

## Example

```js
flattenDepth([1, [2, [3, [4]]]], 2)        // [1, 2, 3, [4]]

const byRole = groupBy(users, (u) => u.role)
// Map { 'eng' => [ada, grace], 'design' => [lin] } — first-seen order

uniqueBy([{ id: 1, v: 'a' }, { id: 1, v: 'b' }], (u) => u.id)
// [{ id: 1, v: 'a' }] — first occurrence wins

chunk(idsGenerator(), 500)                 // bulk-API pages from any iterable
```

## What a senior answer looks like

- `groupBy`/`uniqueBy` lean on `Map`/`Set` and get SameValueZero *and* O(1) key
  lookups for free — no `===` special-casing, no `indexOf` scans, and can say why
  `NaN` still works
- Hole handling is deliberate: index-based `i in arr` checks where hole-skipping is
  specified, iteration protocol where it isn't — and can articulate that `for...of`
  yields `undefined` for holes while `Object.keys`/`in` skip them
- `chunk` validates `size` before touching the source — consuming a generator and
  *then* throwing is an observable side effect the caller can't undo
- `flattenDepth` recurses with `depth - 1` into a shared output array — no
  per-level intermediate arrays, no `concat` churn
- Returns fresh arrays everywhere; can point to the line that guarantees the input
  is never written to

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/08-array-toolkit` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/08-array-toolkit` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
