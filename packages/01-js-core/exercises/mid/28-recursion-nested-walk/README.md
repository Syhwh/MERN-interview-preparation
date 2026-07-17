# 28 — Recursion: Walking Nested Objects

**Difficulty**: Mid-Senior · **Time box**: 45 min · **Topics**: recursion, tree traversal, path accumulation, immutable rebuild, short-circuiting

## Statement

Config trees, API payloads, form state — real data is nested objects and arrays all the
way down. The everyday skill is walking that structure recursively while **threading
context through the recursion**: the path you took to reach the current leaf. This
exercise builds the four moves you reach for constantly — enumerate, transform,
search, and flatten — each one a variation on the same recursive walk.

Implement four functions. All four must be **recursive**.

### Path format

A **path** is a dot-joined string of the keys and array indices taken from the root to a
leaf. Array indices are plain numbers in the dotted path — no brackets:

```js
{ a: { b: [{ c: 1 }] } }   // the 1 is at path 'a.b.0.c'
```

A **leaf** is any value that is neither a plain object nor an array — so numbers,
strings, booleans, `null`, `undefined`, and functions are all leaves. `null` is a leaf
(you do not recurse into it). Empty objects and empty arrays are containers with no
leaves, so they contribute nothing.

## Requirements

1. `deepEntries(obj)` — an array of `[path, leafValue]` pairs, one per leaf, in
   depth-first document order (object keys in insertion order, array items by index).
2. `deepMap(obj, fn)` — a **new** structure of the same shape with every leaf replaced by
   `fn(leafValue, path)`. Arrays stay arrays, objects stay objects. **Must not mutate the
   input** (returns a fresh structure; the original is untouched).
3. `findPath(obj, predicate)` — the **first** path (same DFS order) whose leaf satisfies
   `predicate(leafValue)`, using a recursive search that **short-circuits** (returns as
   soon as it finds a match — it does not build the full list first). Returns `null` if
   no leaf matches.
4. `flatten(obj)` — a flat object mapping each leaf's dotted `path` to its value, e.g.
   `{ 'a.b.0.c': 1 }`.

## Edge cases you must handle

- Arrays mixed with objects at any depth (`{ a: [ { b: 1 }, 2 ] }`).
- `null` and other primitives are leaves (`{ a: null }` → path `'a'`, value `null`).
- Empty object → `[]` / `{}`; nested empties (`{ a: {}, b: [] }`) contribute no leaves.
- `findPath` with no matching leaf → `null`.
- `deepMap` must not mutate the input — the original object and its nested arrays/objects
  are unchanged, and the returned structure is a different reference.

## Constraints

- No external libraries. Plain modern JS (ESM).
- **Solutions must be recursive** — the walk is driven by recursion, not a manual
  worklist/stack loop.
- Inputs are assumed **acyclic** (no shared or circular references). Cycle-safe traversal
  is out of scope here — see SOLUTION.md for how the senior deep-clone/deep-equal
  exercises handle it.
- "Plain object" means a normal object literal (prototype `Object.prototype` or `null`).
  Exotic objects (`Date`, `Map`, class instances) count as **leaves**, not containers.

## Example

```js
const data = { user: { name: 'ada', roles: ['admin', 'dev'] }, active: true }

deepEntries(data)
// [['user.name', 'ada'], ['user.roles.0', 'admin'],
//  ['user.roles.1', 'dev'], ['active', true]]

deepMap(data, (v) => (typeof v === 'string' ? v.toUpperCase() : v))
// { user: { name: 'ADA', roles: ['ADMIN', 'DEV'] }, active: true }

findPath(data, (v) => v === 'dev')  // 'user.roles.1'
findPath(data, (v) => v === 'nope') // null

flatten(data)
// { 'user.name': 'ada', 'user.roles.0': 'admin', 'user.roles.1': 'dev', 'active': true }
```

## What a strong answer looks like

- One small recursive helper does the walk; the four public functions differ only in what
  they do at a leaf (collect, replace, test-and-return, assign). The **path is threaded
  as an accumulator** parameter, extended by one segment per level.
- Distinguishes container from leaf with a single clear predicate (array or plain object
  → recurse; everything else including `null` → leaf) rather than scattered `typeof`
  checks.
- `deepMap` **rebuilds** — `arr.map(...)` for arrays, a fresh object for objects — and can
  point at exactly why the input is never mutated (no assignment into the source).
- `findPath` returns up the stack the instant a match is found (early return on a
  non-null recursive result), so it doesn't enumerate the whole tree — genuine
  short-circuiting, not `deepEntries(...).find(...)`.
- Can state the acyclic assumption out loud and describe what would break (infinite
  recursion) and how a `WeakSet` of seen containers would fix it.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/28-recursion-nested-walk` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/28-recursion-nested-walk` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
