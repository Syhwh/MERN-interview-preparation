# 20 — LRU Cache

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: LRU eviction, Map insertion order, O(1) operations, recency tracking

## Statement

An LRU (Least Recently Used) cache keeps a bounded number of entries and, when it's full,
evicts the one that hasn't been touched for the longest time. It's the backbone of every
memory-sensitive cache — HTTP layers, database buffer pools, memoizers. The elegant trick
in JavaScript is that a `Map` already remembers insertion order, so you can track recency
by deleting and re-inserting a key, and evict by dropping the *first* key — all O(1).

Implement an `LRUCache` class backed by a `Map`.

## Requirements

1. `new LRUCache(capacity)` — `capacity` must be a positive integer; otherwise throw a
   `RangeError`.
2. `get(key)` — returns the value, or `undefined` if absent. A successful `get`
   **refreshes recency** (the key becomes most-recently-used).
3. `put(key, value)` — inserts or updates. Updating an existing key **refreshes its
   recency** and does **not** grow the size. When inserting a new key at capacity, evict
   the least-recently-used entry first.
4. `has(key)` — returns whether the key is present, **without** changing recency.
5. `get size` — the number of entries currently stored.

## Edge cases you must handle

- `capacity <= 0`, non-integer, `NaN`, or `Infinity` → constructor throws `RangeError`.
- `capacity: 1` — every new key evicts the previous one.
- `get` on a missing key returns `undefined` and does not create an entry.
- A stored **`undefined` value** is a real entry: `get` returns `undefined` for it, but
  `has` returns `true` — `has` is how you distinguish present-with-`undefined` from absent.
- Keys are compared by **SameValueZero / identity** (the `Map` contract): two structurally
  equal but distinct objects are two keys; all `NaN` keys collapse to one. Values are stored
  by reference, never cloned.
- Updating an existing key via `put` refreshes recency and keeps `size` unchanged.
- Eviction order reflects mixed `get`/`put` access: a key read via `get` survives an
  eviction that a stale key does not.
- `has` must not count as an access (it doesn't rescue a key from being evicted next).
- At scale (100k writes into a small capacity) `size` never exceeds `capacity`, only the
  most-recently-used window survives, and eviction stays O(1) — no scanning for the LRU.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Back it with a `Map` and use its insertion order for recency — no manual timestamps,
  no scanning for the LRU entry.
- `get`, `put`, `has` must all be O(1).

## Example

```js
const cache = new LRUCache(2)
cache.put('a', 1)
cache.put('b', 2)
cache.get('a')      // 1  → 'a' is now most-recently-used
cache.put('c', 3)   // capacity 2 reached → evicts 'b' (LRU)
cache.has('b')      // false
cache.get('b')      // undefined
cache.get('a')      // 1  (survived)
cache.size          // 2
```

## What a strong answer looks like

- Uses `Map` insertion order as the recency list: a hit does `delete` + `set` to move the
  key to the newest position; eviction removes `map.keys().next().value` (the oldest).
- Keeps every operation O(1) — no timestamps, no array scans, no sorting.
- Distinguishes `get` (refreshes recency) from `has` (does not) deliberately, and knows
  why a monitoring `has` shouldn't disturb eviction.
- Handles the "update existing key" case by refreshing recency without changing `size`,
  and evicts **before** inserting so the cache never transiently exceeds capacity.
- Validates `capacity` up front with a `RangeError` rather than misbehaving on `0`/negative.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/20-lru-cache` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/20-lru-cache` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
