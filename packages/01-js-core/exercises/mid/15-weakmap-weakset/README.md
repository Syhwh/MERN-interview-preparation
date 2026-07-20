# 15 — WeakMap and WeakSet

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: WeakMap, WeakSet, private data, identity caching, garbage collection

## Statement

`WeakMap` and `WeakSet` key their entries by **object identity** and hold those keys
*weakly* — once an object is unreachable everywhere else, its entry can be garbage
collected automatically. That makes them the right tool for associating data with objects
you don't own (attaching private state to a DOM node, caching a derived value per
instance, tracking which objects you've already visited) without leaking memory.

Implement three small utilities built on `WeakMap` / `WeakSet`.

## Requirements

1. `createPrivateStore()` — returns `{ set(obj, data), get(obj), has(obj) }` backed by a
   private `WeakMap`. `set` associates `data` with `obj`; `get` returns it (or `undefined`);
   `has` reports presence. Distinct objects get distinct data.
2. `memoizeByObject(fn)` — returns a wrapper that caches `fn`'s result **per object
   argument** in a `WeakMap`. Called again with the same object → returns the cached value
   without re-invoking `fn`. `fn` takes exactly one object argument.
3. `createVisitedTracker()` — returns `{ markVisited(obj), wasVisited(obj) }` backed by a
   `WeakSet`. `markVisited` records an object; `wasVisited` reports whether it was recorded.
4. A non-object key (a primitive) passed to `set` / `get` / `has` / the memoized wrapper /
   `markVisited` / `wasVisited` throws a `TypeError`.

## Edge cases you must handle

- Two distinct objects receive independent data / cache entries / visited state.
- The same object hits the cache: `fn` runs exactly once across repeated calls.
- `get` / `has` on an object that was never stored returns `undefined` / `false`.
- Passing a primitive (number, string, boolean, `null`, `undefined`, **`symbol`**,
  **`bigint`**) anywhere an object key is required throws `TypeError`. The contract rejects
  *all* primitives up front — including symbols — so behavior is uniform and does not
  depend on the engine's evolving WeakMap-key rules. Functions and arrays are objects and
  are valid keys.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Back the private data with a `WeakMap` / `WeakSet` — do not use a `Map`/`Set` or an
  array (they'd retain the keys and defeat GC).
- The backing collection must not be reachable from outside the returned API.

## Example

```js
const store = createPrivateStore()
const user = { id: 1 }
store.set(user, { token: 'abc' })
store.get(user)        // { token: 'abc' }
store.has({ id: 1 })   // false — different object

let calls = 0
const heavy = memoizeByObject((obj) => { calls++; return obj.id * 2 })
heavy(user)  // 2  (calls === 1)
heavy(user)  // 2  (calls === 1, cached)

const tracker = createVisitedTracker()
tracker.markVisited(user)
tracker.wasVisited(user)   // true
tracker.wasVisited({})     // false
```

## What a strong answer looks like

- Closes over a `WeakMap`/`WeakSet` so the storage is genuinely private and GC-friendly —
  nothing leaks the backing collection.
- Validates object-ness up front (`typeof key === 'object' && key !== null`, or
  `typeof === 'function'`) and throws a `TypeError` with a clear message, rather than
  letting the built-in throw an opaque one — or worse, silently mis-storing.
- `memoizeByObject` uses `has` (not a truthiness check) so a cached `undefined`/`0`/`false`
  result is still treated as a hit.
- Can explain the GC win: entries vanish when the key object becomes unreachable, so
  long-lived caches don't pin short-lived objects in memory.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/15-weakmap-weakset` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/15-weakmap-weakset` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
