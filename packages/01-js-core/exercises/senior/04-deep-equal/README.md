# 04 — Deep equality with cycles

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: structural equality, SameValueZero, prototype identity, Map/Set semantics, TypedArrays, cyclic references

## Statement

Your snapshot-testing library needs its core primitive: `deepEqual(a, b)`. This is
one of those functions everyone thinks is a weekend `for…in` loop until it meets real
data: `NaN`s inside arrays, invalid `Date`s, sparse arrays, symbol keys, `Map`s built
in different insertion orders, typed arrays from a binary parser — and state trees
that reference themselves.

Implement `deepEqual(a, b)` returning a boolean. No exceptions for exotic input, no
infinite loops on cycles, no false positives from lossy serialization tricks.

```js
deepEqual({ a: [1, NaN] }, { a: [1, NaN] })   // true
deepEqual(new Map([[1, 'x']]), new Map([[1, 'x']]))  // true

const a = { name: 'root' }; a.self = a
const b = { name: 'root' }; b.self = b
deepEqual(a, b)                                // true — cycles must terminate
```

## Requirements

1. **Primitives** compare with **SameValueZero**: `NaN` equals `NaN`, `+0` equals
   `-0`, no type coercion (`1` ≠ `'1'`, `null` ≠ `undefined`).
2. **Prototype identity gate**: two objects with different prototypes are never
   equal (`{}` vs `Object.create(null)`, plain object vs class instance, object vs
   array). Two `Object.create(null)` objects compare by contents.
3. **Date** by time value — invalid dates (both `NaN` time) equal each other.
   **RegExp** by `source` + `flags`. **Boxed primitives** (`new Number(1)`) by
   wrapped value (SameValueZero) — never equal to the bare primitive.
4. **Arrays**: same length, and holes are respected — a sparse hole is **not** equal
   to an explicit `undefined`.
5. **Plain objects**: own **enumerable** string *and* symbol keys; key-count check so
   `{ a: 1 }` ≠ `{ a: 1, b: undefined }`; values deep-compared.
6. **Map**: same size; keys matched by **SameValueZero identity only** (two
   structurally-equal key objects are different keys); values deep-compared;
   insertion order irrelevant.
7. **Set**: same size; membership by **deep equality**; order irrelevant. Two
   distinct-but-deep-equal members must both find partners (multiplicity counts).
8. **TypedArrays and ArrayBuffer**: byte-wise equality; different typed-array types
   are never equal even with identical bytes (the prototype gate covers this).
9. **Functions**: reference equality only.
10. **Cycles**: self- and mutually-referencing structures must not loop forever;
    two structures whose cycles match topologically are equal.

## Edge cases you must handle

- `NaN` vs `NaN` (top-level and nested), `+0` vs `-0`, `1` vs `'1'`, `null` vs `undefined`
- Invalid `Date` vs invalid `Date` (equal) and invalid vs valid (not equal)
- RegExp same source with different flags → not equal
- Sparse `[ , 1]` vs `[undefined, 1]` → **not** equal; two arrays with matching holes → equal
- `{ a: 1 }` vs `{ a: 1, b: undefined }` → not equal (key count); `{ a: undefined }`
  vs `{}` → not equal; missing key vs `undefined` value distinguished
- Symbol-keyed properties compared (same symbol, different values → not equal;
  missing symbol key → not equal)
- `{}` vs `Object.create(null)` → not equal; two `Object.create(null)` with the same
  entries → equal; class instance vs `{ …sameFields }` → not equal
- Array vs `{ 0: …, 1: …, length: 2 }` with the same indices → not equal
- Map keys by identity: `new Map([[{k:1}, 'v']])` twice → **not** equal; `NaN` as a
  Map key works; Map values deep-compared; different insertion order → equal
- Set order-insensitive; `Set` of two distinct-but-deep-equal objects vs a set where
  only one matches → not equal
- `Uint8Array` vs `Int8Array` with identical bytes → not equal; equal typed arrays,
  differing contents, `ArrayBuffer` byte-wise; views over a shared buffer compare by
  their own bytes
- Boxed: `new Number(1)` vs `new Number(1)` → equal; vs `new Number(2)` → not; vs
  bare `1` → not
- Functions: same reference equal, identical source not equal
- Cycles: self-loop vs self-loop → equal; matching topology (`a.self = a` vs
  `b.self = b`) → equal; cyclic structures differing in a non-cyclic field → not
  equal; mutually-referencing pairs; cyclic arrays

## Decision (record before you implement)

Comparing two `Set`s (or any unordered collection whose members are deep-compared)
forces a matching-strategy choice you must make **before** coding and record in
`DECISION.md`:

- **Greedy consumption** — take the first not-yet-used partner that deep-equals
  each member. Simple, O(k²), and **sound only when the match relation is
  transitive**.
- **Backtracking / bipartite matching** — search with rollback so a perfect
  pairing is never missed. Needed the moment "equal" becomes "close enough."

Deep equality *is* an equivalence relation, so greedy is correct here — but the
suite grades the equality *outcome*, not your strategy; `DECISION.md` is where you
prove you know **why** greedy is safe and what one change to the relation would
break it. This is a soundness argument, not a branch the tests accept two ways.

## Constraints

- No external libraries. Plain modern JS (ESM).
- No serialization shortcuts — `JSON.stringify` comparison is disqualifying (loses
  `undefined`/symbols/holes, throws on cycles and BigInt, order-sensitive).
- Cycle tracking must not leak: the tracker must never retain compared objects after
  the call returns.
- Aim for O(n) over the structure size; Set matching may be O(k²) in members per
  set — know and say why.

## Example

```js
deepEqual([NaN], [NaN])                             // true
deepEqual([ , 1], [undefined, 1])                   // false — hole ≠ undefined
deepEqual(new Set([{ x: 1 }]), new Set([{ x: 1 }])) // true — deep membership
deepEqual(new Map([[{}, 1]]), new Map([[{}, 1]]))   // false — Map keys by identity
deepEqual(new Uint8Array([1]), new Int8Array([1]))  // false — different types
```

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/04-deep-equal` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/04-deep-equal` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
