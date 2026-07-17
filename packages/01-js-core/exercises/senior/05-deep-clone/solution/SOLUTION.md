# Solution notes — Deep Clone

## Approach

A single recursive `cloneValue(value, seen)` with three layers:

1. **Pass-through gate** — `value === null || typeof value !== 'object'` returns the
   value as-is. That covers every primitive *and* functions (whose closure state is
   unclonable — sharing the reference is the documented decision).

2. **Identity registry** — a `WeakMap` mapping source → clone, checked before any
   dispatch. The crucial detail is *when* entries are written: **before recursing into
   children** (`register()` runs right after each container is constructed, while it is
   still empty). A cycle like `obj.self = obj` then resolves to the in-progress clone
   instead of recursing forever, and diamond references (`a.ref === b.ref`) resolve to
   the *same* clone on the second encounter. One WeakMap per top-level call — no
   module-level state, so concurrent/nested clones can't cross-contaminate.

3. **Type dispatch** — concrete built-ins first (`Date`, `RegExp` with
   source/flags/`lastIndex`, `ArrayBuffer`, `ArrayBuffer.isView` for TypedArrays and
   DataView, `Map`, `Set`, `Array`), then the generic object path:
   `Object.create(Object.getPrototypeOf(value))` keeps class instances and
   null-prototype objects intact, and `Object.keys` + enumerable
   `getOwnPropertySymbols` copies exactly the own enumerable surface. For arrays the
   same key-walk is what preserves sparseness: `Object.keys` never yields holes, and
   `new Array(length)` starts all-holes.

## Key decisions & tradeoffs

- **Register-before-recurse** is the whole cycle story. Registering after populating
  children (the intuitive order) stack-overflows on `obj.self = obj`. Worth saying out
  loud in an interview.
- **`defineProperty` over assignment** in the copy loop: the source's getters were
  already executed by the property *read* (snapshot semantics — the README's
  documented accessor tradeoff), and *defining* on the clone cannot trigger a setter
  inherited from the preserved prototype, which plain assignment could.
- **Functions by reference**: cloning a function would at best produce a wrapper with
  the same code but detached identity and shared closure anyway. A snapshot wants the
  same behavior object; state libraries (Redux, Immer) make the same call.
- **Each TypedArray view gets its own buffer** (sliced to the view's byte range).
  `structuredClone` preserves multiple views over one shared buffer; supporting that
  means cloning the underlying buffer once via the registry and reconstructing
  offsets — deliberate scope cut, easy to name as the extension.
- **Own enumerable properties only** — matches `structuredClone` and spread semantics.
  Non-enumerables and prototype-owned data stay behind (the prototype itself is
  shared by reference, which is what "instances stay instances" means).

## Complexity

- Time: O(n) — each reachable value is visited once; the WeakMap turns shared
  subtrees and cycles into O(1) lookups instead of re-walks.
- Space: O(n) for the clone plus O(objects) for the registry; recursion depth is
  O(nesting depth) — a pathological 100k-deep chain would need an explicit stack.

## What interviewers probe next

- *"Why must the WeakMap entry be set before recursing?"* — Because a cycle re-enters
  `cloneValue` with the same source while its clone is still being populated; the
  registry is the only thing standing between you and infinite recursion.
- *"Why WeakMap and not Map?"* — Semantically either works (the registry dies with the
  call), but WeakMap communicates "keys are object identities, never enumerated" and
  won't extend object lifetimes if a caller holds the registry longer than expected.
- *"How would you support class instances with private fields or internal slots?"* —
  You can't from the outside; offer a protocol (e.g. a `[Symbol.for('clone')]` method
  the walker calls when present), which is how libraries like Immer expose hooks.
- *"How does this differ from `structuredClone`?"* — structuredClone drops prototypes
  (class instances come back as plain objects), throws on functions and symbols, but
  handles platform objects (Blob, File) and transferables. This clone makes the
  opposite tradeoffs; knowing *which tool for which job* is the senior signal.
