# Solution notes — Memoize (TTL, no LRU)

## Approach

Two separable concerns behind a closure:

1. **Key derivation** — a per-argument serializer joined into one string key. For
   primitives it implements SameValueZero for free: `String(NaN) === 'NaN'` makes `NaN`
   self-equal, and `String(-0) === '0'` collapses `+0`/`-0`. Type tags (`num:`, `str:`,
   `bool:`, …) keep `1` distinct from `'1'`, and `JSON.stringify` on strings escapes the
   ` ` joiner so string content can't forge a boundary. Symbols receive stable ids so
   identity is preserved even when descriptions match. Object/function arguments share
   one deliberately weak `ref` tag, which is why callers pass a resolver such as
   `(user) => user.id` when reference distinctions matter.

2. **Storage + expiry** — a single `Map<key, { value, expiresAt }>`. A read is a `get`
   plus a `now < expiresAt` compare; `expiresAt = now + ttlMs` at write time (or
   `Infinity` with no TTL). TTL is checked lazily on read — no timers to leak or clear.

`fn.apply(this, args)` runs *before* the cache write, so a synchronous throw stores
nothing. `this` is forwarded to both `fn` and the resolver via `apply`.

## Key decisions & tradeoffs

- **String keys over identity keying**: a mid-level cache keyed on primitives is simple
  and allocation-light. The tradeoff is that object arguments aren't distinguished by the
  default key — surfaced explicitly as the resolver's job rather than hidden behind a
  WeakMap identity registry (that, plus LRU, is the senior variant).
- **`>= ttlMs` means stale at exactly the boundary** — chosen and tested explicitly;
  off-by-one at the boundary is exactly what interviewers poke at.
- **Lazy TTL** keeps stale entries in memory until touched. Without LRU the cache is
  unbounded, so `clear()`/`delete()` are the pressure valve — noted in the contract.
- **Invoke-before-cache** keeps failure semantics honest: no half-written entry, and any
  older stale entry stays put until a successful recompute overwrites it.

## Complexity

- Hit / miss / insert / delete: O(1) amortized, plus O(#args) key derivation.
- Space: O(distinct live keys) — unbounded without an LRU; caller-managed via clear/delete.

## What interviewers probe next

- *"Why not `JSON.stringify(args)` as the key?"* — O(size of object) per call, throws on
  cycles/BigInt, treats structurally-equal-but-distinct objects as the same call, and
  can't represent functions/symbols. Type-tagged primitive keys are O(#args) and honest.
- *"How would you support object arguments without a resolver?"* — a WeakMap identity
  registry mapping each object to a stable id (no leak, no serialization). That's the
  senior version's move; here it's intentionally the resolver's responsibility.
- *"What's missing for production?"* — bounded size (LRU/LFU eviction) and async support
  (cache the promise, share in-flight work, evict on rejection). Both are the senior tier.
- *"Is lazy expiry always fine?"* — for a bounded, frequently-read cache yes; a
  write-heavy long-lived cache leaks stale entries until read, so you'd add periodic
  sweeping or an eviction bound.
