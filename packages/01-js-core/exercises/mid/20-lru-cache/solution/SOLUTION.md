# Solution notes — LRU Cache

## Approach

The whole implementation rests on one property: **a `Map` iterates in insertion order**.
Treat that order as the recency list — the *first* key is least-recently-used, the *last*
is most-recently-used. Then every LRU operation is O(1) with no timestamps and no scanning:

- **`get`**: on a hit, read the value, then `delete(key)` + `set(key, value)`. That moves
  the key to the back (newest). A miss returns `undefined` and touches nothing.
- **`put`**: if the key exists, `delete` it first (so the re-`set` refreshes recency and
  `size` stays flat). Otherwise, if we're **at** capacity, evict the LRU —
  `map.keys().next().value` is the front key — *before* inserting, so the cache never
  transiently exceeds capacity. Then `set`.
- **`has`**: a plain `map.has` with **no** reordering — monitoring presence must not rescue
  a key from eviction, which is a real semantic distinction from `get`.
- **`size`**: delegates to `map.size` (O(1)).

`capacity` is validated in the constructor (`Number.isInteger && > 0`) so a `0`, negative,
fractional, or `NaN` capacity fails loudly instead of producing a cache that can't hold
anything or evicts incorrectly.

## Key decisions & tradeoffs

- **Map-order recency vs a hash map + doubly linked list**: the textbook LRU pairs a hash
  map with a manual DLL to get O(1) move-to-front and evict-from-back. JS's `Map` gives us
  both for free via `delete`+`set` and `keys().next()`. It's dramatically simpler and O(1)
  amortized on V8; a hand-rolled DLL only pays off at extreme scale or when you need to
  avoid the delete/re-insert churn.
- **`get` refreshes, `has` doesn't**: deliberate and tested. `has` is for observation
  (metrics, conditional logic) and shouldn't perturb eviction; `get` is a real use and
  should. Conflating them is a classic subtle bug.
- **Evict before insert**: guarantees the invariant `size <= capacity` holds at every
  observable moment, and handles `capacity: 1` cleanly.
- **Update keeps size flat**: `put` on an existing key deletes-then-sets, so it refreshes
  recency without ever tripping the eviction branch.

## Complexity

- `get`, `put`, `has`, `size`: **O(1)** (amortized for the delete/re-insert pair).
- Space: O(capacity).

## What interviewers probe next

- *"Why `delete` then `set` instead of just `set`?"* — `set` on an existing key updates the
  value but keeps its old position, so recency wouldn't refresh. `delete`+`set` re-appends
  it as newest.
- *"Should `has` update recency?"* — No; it's a non-mutating query. The test proves a
  `has`'d key is still evicted next, unlike a `get`'d one.
- *"How does the classic hash-map-plus-linked-list version compare?"* — Same O(1) bounds;
  more code but avoids relying on `Map` iteration order and can be tuned (e.g. intrusive
  nodes). Worth naming to show you know the canonical structure.
- *"LFU or TTL variants?"* — LFU needs frequency counts and a min-frequency bucket
  structure; TTL adds lazy expiry on read. Both build on this skeleton.
