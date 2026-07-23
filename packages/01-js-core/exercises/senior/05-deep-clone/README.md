# 05 — Deep Clone

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: recursion, WeakMap, reference identity, prototypes, built-in types

## Statement

Your state-management layer snapshots application state before every action so it can
diff, undo, and time-travel. The folklore `JSON.parse(JSON.stringify(...))` trick
silently corrupts half of it — Dates become strings, `undefined` disappears, Maps
become `{}`, cycles throw — and `structuredClone` is off the table too (it drops
prototypes and throws on functions, and this exercise forbids it anyway).

Implement `deepClone(value)` — a structural deep clone that real state survives.

The hard parts are exactly the ones ad-hoc implementations get wrong: **cycles**
(state that references itself must not blow the stack), **shared references** (two
paths to the same object must remain two paths to the same *clone*), sparse arrays,
prototypes, and the built-in container types.

## Requirements

1. **Primitives pass through** unchanged: numbers (including `NaN`), strings,
   booleans, `null`, `undefined`, bigints, symbols.
2. **Functions are returned by reference**, not cloned — a documented decision
   (closure state cannot be cloned; sharing the reference is the only honest option).
3. **Plain objects**: copy own **enumerable** string *and* symbol keys. The clone's
   prototype is the source's prototype (`Object.create(Object.getPrototypeOf(obj))`) —
   class instances stay instances of their class; null-prototype objects stay
   null-prototype.
4. **Accessors are read, not preserved**: a getter on the source contributes its
   *current value* to the clone as a plain data property (documented tradeoff — the
   clone is a snapshot, not a live view).
5. **Arrays**: `length` is preserved and **holes stay holes** (`i in clone` is
   `false`), never `undefined` slots.
6. **Built-in types**: `Date`; `RegExp` (source + flags + `lastIndex`); `Map` and
   `Set` (keys *and* values deep-cloned); TypedArrays and `ArrayBuffer` (fresh,
   independent memory — mutating the original must not affect the clone).
7. **Cycles and shared references preserve identity**: if the source references one
   object from two places, the clone references one *clone* from those two places.
   `obj.self === obj` clones to `clone.self === clone` — no infinite recursion, no
   duplicated subtrees.

## Edge cases you must handle

- A self-referencing object (`obj.self === obj`)
- Diamond references: `original.a.ref === original.b.ref` → `clone.a.ref === clone.b.ref` (and neither is the original)
- Sparse arrays: holes are preserved as holes, not converted to `undefined`
- `Object.create(null)` objects (no prototype — must not crash on inherited-method assumptions)
- A `Map` whose value refers back to the parent object (cycle through a container)
- Empty everything: `{}`, `[]`, `new Map()`, `new Set()`, zero-length TypedArray
- An object with a getter: the clone holds the getter's value at clone time as a data property (the accessor itself is not copied)

## Constraints

- **`structuredClone` is forbidden. JSON round-trips (`JSON.parse(JSON.stringify(...))`) are forbidden.** Write the traversal yourself.
- No external libraries. Plain modern JS (ESM).
- The input must never be mutated.
- One visit per node: overall O(n) in the number of values reached — cycle handling
  must not degrade to exponential re-cloning of shared subtrees *(hint: WeakMap)*.

## Example

```js
const shared = { unit: 'ms' }
const state = {
  createdAt: new Date(),
  matcher: /^err/i,
  latencies: new Map([['p50', { value: 12, meta: shared }]]),
  tags: new Set(['prod']),
  a: shared,
}
state.self = state

const copy = deepClone(state)
copy.self === copy                                  // true — cycle preserved
copy.a === copy.latencies.get('p50').meta           // true — shared ref preserved
copy.a === shared                                   // false — it's a clone
copy.createdAt instanceof Date                      // true
copy.latencies.get('p50').value = 99                // original untouched
```

## What a senior answer looks like

- A **WeakMap `seen` registry**, consulted before dispatch and written **before
  recursing into children** — that single ordering decision is what makes cycles work
- Dispatch on concrete type (Date, RegExp, ArrayBuffer/views, Map, Set, Array) *before*
  the generic object path, each branch registering its clone for identity sharing
- Copies own enumerable keys via `Object.keys` + `Object.getOwnPropertySymbols`
  (filtered for enumerability) — which also preserves array holes for free
- Uses `Object.defineProperty` (or is able to explain why plain assignment risks
  triggering inherited setters on the clone)
- States the deliberate decisions out loud: functions by reference, accessors
  flattened to values, per-view buffers for TypedArrays

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/05-deep-clone` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/05-deep-clone` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
