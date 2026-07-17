# 21 — Memoize (TTL, no LRU)

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: closures, Map, cache invalidation, argument identity, `this`

## Statement

You keep recomputing the same derived values — pricing, permission checks, formatted
labels — from the same inputs. A small `memoize` wrapper caches the result of a pure-ish
function keyed by its arguments, so the work happens once per distinct call.

This is the everyday version: a **TTL** for freshness and a pluggable **key resolver**,
but no LRU eviction (that's the senior variant). Get the argument-to-key mapping and the
expiry boundary right.

Implement `memoize(fn, options?)` that returns a memoized version of `fn`.

```js
const memoized = memoize(fn, {
  ttlMs: 5_000,                   // optional: entries older than this are recomputed
  resolver: (...args) => unknown, // optional: custom cache-key function
})
```

## Requirements

1. `memoized(...args)` returns the same result as `fn(...args)`, invoking `fn` at most
   once per distinct key (until the entry expires or is deleted).
2. **Default keying** distinguishes **primitive** arguments the way `SameValueZero` does,
   per argument: `1` and `'1'` differ, `NaN` equals `NaN`, `+0` equals `-0`, and `f()`
   differs from `f(undefined)`. Object/function arguments all collapse to the same tag
   under the default key — pass a `resolver` (e.g. `(user) => user.id`) to key object
   arguments meaningfully.
3. `this` is forwarded to **both** `fn` and `resolver`.
4. **TTL**: with `ttlMs`, an entry whose age is `>= ttlMs` is stale — the next call
   recomputes and re-caches. Expiration is **lazy** (checked on read via `Date.now()`, no
   timers).
5. **Failures are not cached**: if `fn` throws synchronously, nothing is stored.
6. API surface: `memoized.clear()`, `memoized.delete(...args)` (returns a boolean), and a
   readonly `memoized.size` (entries currently stored; stale-but-untouched entries still
   count until read or deleted).

## Edge cases you must handle

- Zero-argument functions
- `1` vs `'1'`, `null` vs `undefined`, `f()` vs `f(undefined)`
- `NaN` equals `NaN`; `+0` equals `-0` (SameValueZero)
- Exact TTL boundary — age `=== ttlMs` is **stale** (recompute)
- `clear()` empties the cache; `delete(...args)` returns whether an entry existed
- `this` reaches both `fn` and `resolver`
- A synchronous throw is not cached — the next call re-invokes `fn`
- A custom resolver collapses two distinct objects with the same key to one cache entry

## Constraints

- No external libraries. Plain modern JS (ESM).
- No LRU — the cache is unbounded until you `clear()`/`delete()` or entries go stale.
- Hits must be O(1)-ish — no scanning all entries per call. Reach for a `Map`.

## Example

```js
let calls = 0
const price = memoize((sku) => { calls++; return lookupPrice(sku) }, { ttlMs: 1000 })

price('abc') // computed  (calls === 1)
price('abc') // cached    (calls === 1)
// ...1000ms later:
price('abc') // recomputed (TTL expired, calls === 2)
```

## What a strong answer looks like

- A single `Map<key, { value, expiresAt }>`; hits are a `get` + a timestamp compare, not a scan.
- Per-argument key derivation that gets SameValueZero for free (`String(NaN) === 'NaN'`,
  `String(-0) === '0'`) rather than reaching for `JSON.stringify(args)`.
- Invokes `fn` **before** writing the cache, so a synchronous throw stores nothing.
- Lazy TTL: `now < expiresAt` on read, and `>= ttlMs` treated as stale — no `setTimeout` bookkeeping.
- Forwards `this` with `fn.apply(this, args)` (a `function`, not an arrow) to both `fn` and the resolver.
- Names the resolver limitation out loud: the default key can't tell two distinct objects
  apart, which is exactly what the resolver is for.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/21-memoize-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/21-memoize-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
