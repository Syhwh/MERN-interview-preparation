# Solution notes — singleFlight (in-flight deduplication)

## Approach

A `Map` from key → in-flight promise. On each call, derive the key (`keyFn`, defaulting
to the first argument). If an entry exists, return it — concurrent callers share one
promise, so `fn` runs once. Otherwise invoke `fn`, store the promise, and attach a
settle handler that **removes** the entry so the next call re-invokes. The clear runs on
both fulfillment and rejection, so failures are never cached.

## Key decisions & tradeoffs

- **Clear on settle, not just fulfillment** — caching a rejection would turn a transient
  blip into a sticky failure. Clearing on both outcomes makes the next call a fresh retry.
  This is the opposite policy from a result cache, and the distinction is the whole point.
- **Async IIFE `(async () => fn.apply(this, args))()`** normalizes a synchronous throw into
  a rejected promise, so the clear-on-settle path is uniform — no separate try/catch for
  sync throws.
- **Identity guard in `clear`** (`inflight.get(key) === promise`) prevents a late-settling
  old promise from deleting a *newer* entry that reused the same key. Cheap insurance
  against a subtle race.
- **`keyFn` default = first arg** covers the common `load(id)` shape while staying
  overridable for multi-arg or object keys.
- **Not a cache** — once settled the value is gone; this collapses *concurrent* duplicate
  work only. Pair with `memoize` if you also want to reuse settled results.

## Complexity

- O(1) per call (Map get/set/delete). At most one in-flight promise per distinct key.

## What interviewers probe next

- *"Difference from memoization?"* — Memoize caches settled results; singleFlight only
  shares *in-flight* work and forgets on settle. Different lifetimes, different goals.
- *"Why not cache rejections?"* — Failures are usually transient (network, contention);
  caching them would deny retries. If a failure is permanent, that's the caller's policy.
- *"Object keys?"* — The default first-arg key uses `Map` identity/`SameValueZero`; pass a
  `keyFn` to derive a stable string/number key from object arguments.
