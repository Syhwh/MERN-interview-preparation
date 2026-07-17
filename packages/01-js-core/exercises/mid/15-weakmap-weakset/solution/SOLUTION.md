# Solution notes — WeakMap and WeakSet

## Approach

All three utilities close over a private weak collection and expose only a small method
surface. Closing over the collection is what makes the data genuinely private — there is
no reference to the `WeakMap`/`WeakSet` anywhere outside the returned object.

- **`createPrivateStore`** wraps a `WeakMap` with `set`/`get`/`has`. Because a `WeakMap`
  keys by object identity, two structurally-identical literals (`{id:1}` and `{id:1}`)
  are different keys — `has({id:1})` after `set(other, …)` is `false`.
- **`memoizeByObject`** caches `fn(obj)` in a `WeakMap` keyed by the argument. The hit
  check uses `cache.has(obj)`, **not** `cache.get(obj) ?? …`, so a legitimately cached
  `undefined`, `0`, or `false` still counts as a hit and never re-invokes `fn`.
- **`createVisitedTracker`** wraps a `WeakSet` with `markVisited`/`wasVisited` — the
  canonical "have I seen this object?" use case (graph traversal, cycle detection).

A shared `assertObjectKey` guard runs on every entry point. Weak collections *do* throw on
primitive keys on their own, but we throw a `TypeError` with a clear message up front so
the failure is explicit and consistent across `get`/`has`/`markVisited` (which wouldn't
otherwise throw — `WeakMap.get(1)` just returns `undefined`, silently hiding the misuse).

## GC semantics (not runtime-tested)

The defining property of `WeakMap`/`WeakSet` is that they hold their keys **weakly**: an
entry does not keep its key object alive. Once the key becomes unreachable everywhere
else in the program, the garbage collector is free to reclaim both the key and its
associated value/membership — automatically, with no `delete` call.

This is exactly why these collections are the right backing here:

- A `Map`/`Set`/array would hold a **strong** reference, pinning every object you ever
  passed in for the lifetime of the store — a classic memory leak in long-lived caches
  and trackers.
- With a `WeakMap`, a per-instance cache entry disappears when the instance does.

GC timing is non-deterministic and unobservable from user code (there's no way to force
collection or enumerate a weak collection), so this behavior is **documented, not tested**
— the test suite covers identity, hit/miss, and primitive-key rejection instead.

## Key decisions & tradeoffs

- **`has` over truthiness in the memoizer**: the single most common bug in a memoize is
  treating a falsy cached value as a miss. `has` is correct and self-documenting.
- **Explicit `TypeError` guard**: turns an inconsistent set of built-in behaviors
  (`set` throws, `get` silently returns `undefined`) into one predictable contract.
- **Functions count as object keys**: `typeof fn === 'function'`, and functions are valid
  `WeakMap` keys, so the guard admits them.
- **No eviction API**: entries are managed by GC, which is the whole point; adding manual
  `delete` would be fine but isn't required.

## Complexity

- `set`/`get`/`has`/`markVisited`/`wasVisited`/memoized hit: O(1).
- Space: bounded by the number of *reachable* keys — unreachable ones are reclaimed.

## What interviewers probe next

- *"Why not a `Map` here?"* — A `Map` holds keys strongly and leaks; it also can't be
  iterated to prove there's no leak. `WeakMap` reclaims entries when keys die.
- *"Can you iterate a `WeakMap`?"* — No `size`, no `keys()`, no `clear()` in older specs;
  weakness makes enumeration meaningless, which is the tradeoff for automatic cleanup.
- *"How would you cache by primitive too?"* — Split storage: a `Map` for primitives, a
  `WeakMap` for objects, dispatched on `typeof`. You lose GC benefits for the primitive
  half.
- *"`WeakRef`/`FinalizationRegistry`?"* — The lower-level tools if you need to observe
  reclamation or hold a weak reference to a single object; rarely needed, easy to misuse.
