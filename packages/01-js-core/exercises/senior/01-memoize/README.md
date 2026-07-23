# 01 — Memoize with TTL and LRU

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: closures, Map/WeakMap, cache invalidation, argument identity

## Statement

Your service computes expensive derived data (pricing, permissions, geo lookups). You
need a general-purpose `memoize` utility the whole team can rely on — which means it
has to get the hard parts right: how arguments map to cache keys, how entries expire,
and how the cache stays bounded under load.

Implement `memoize(fn, options?)` that returns a memoized version of `fn`.

```js
const memoized = memoize(fn, {
  ttlMs: 5_000,     // optional: entries older than this are recomputed
  maxSize: 100,     // optional: LRU eviction beyond this many entries
  resolver: (...args) => string,  // optional: custom cache-key function
})
```

## Requirements

1. `memoized(...args)` returns the same result as `fn(...args)`, invoking `fn` at most
   once per distinct argument list (until invalidated).
2. **Default keying** distinguishes arguments the way `SameValueZero` does, per argument:
   - `1` and `'1'` are different keys; `NaN` equals `NaN`; `+0` equals `-0`
   - objects/functions are keyed by **reference identity**, not structure
   - `f()` and `f(undefined)` are different calls
3. `this` is forwarded to both `fn` and `resolver`.
4. **TTL**: with `ttlMs`, an entry whose age is `>= ttlMs` is stale — the next call
   recomputes and re-caches. Expiration is lazy (no timers).
5. **LRU**: with `maxSize`, inserting beyond capacity evicts the least-recently-used
   entry. A cache **hit refreshes recency**.
6. **Failures are not cached**: if `fn` throws synchronously, nothing is stored. If
   `fn` returns a promise that rejects, the entry is evicted so a later call retries
   (the returned promise itself is passed through unmodified).
7. API surface: `memoized.clear()`, `memoized.delete(...args)` (returns boolean), and
   a readonly `memoized.size` (entries currently stored, expired-but-unpruned may count).

## Edge cases you must handle

- Zero-argument functions
- `NaN`, `+0`/`-0`, `undefined` vs missing argument, `null` vs `undefined`
- `bigint` keyed apart from an equal-valued `number` (`1n` ≠ `1`); registered
  symbols (`Symbol.for('x')`) collapse to one key, distinct unregistered symbols
  do not; a multi-arg list must never collide with its joined string (`('a','b')`
  ≠ `('a,b')`) and `NaN` must never collide with `null`
- Two different objects with identical shape → two different entries
- `maxSize: 1` (every distinct call evicts the previous entry)
- A cache hit on entry A, then inserting past capacity, must evict B — not A
- Synchronous throw → next call re-invokes `fn`
- Rejected promise → next call re-invokes `fn`; a **pending** promise is shared
  (concurrent callers get the same in-flight promise — no dogpile)

## Constraints

- No external libraries. Plain modern JS (ESM).
- Cache-key computation must not serialize whole objects (no `JSON.stringify` of
  arguments) — object arguments must be keyed by identity and must not leak memory
  after the objects are otherwise unreachable *(hint: WeakMap)*.
- Hits must be O(1)-ish — no scanning all entries per call.

## Example

```js
let calls = 0
const slowSquare = memoize((n) => { calls++; return n * n }, { ttlMs: 1000, maxSize: 2 })

slowSquare(2) // 4  (computed)
slowSquare(2) // 4  (cached, calls === 1)
slowSquare(3) // 9
slowSquare(4) // 16 — cache full: evicts LRU entry
// ...1001ms later:
slowSquare(3) // recomputed (TTL expired)
```

## What a senior answer looks like

- Uses `Map` insertion order for LRU (delete + re-set on hit) instead of timestamps or arrays
- Keys object arguments through a `WeakMap` identity registry — no leaks, no serialization
- Caches the **promise**, not the resolved value, so concurrent callers share in-flight work; evicts on rejection without swallowing or replacing the caller's promise
- Lazy TTL check on read — no `setTimeout` bookkeeping
- Forwards `this` correctly (`function` + `apply`, not arrow)
- Clean separation: key derivation, storage policy (TTL/LRU), and invocation are readable as distinct concerns

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/01-memoize` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/01-memoize` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
