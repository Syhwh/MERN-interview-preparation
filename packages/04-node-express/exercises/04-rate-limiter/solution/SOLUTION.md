# Solution notes — Sliding-Window Rate Limiter

## Approach

The store keeps, per key, a **sorted array of hit timestamps** — the "log". Every
`hit(key, now, windowMs)`:

1. Computes `cutoff = now - windowMs` and drops the prefix of timestamps `<= cutoff`.
   Because timestamps arrive monotonically from `Date.now()`, each log is already
   sorted, so the survivors are a contiguous suffix — a single scan finds the boundary.
2. Appends `now` (even for over-limit requests — log semantics: the request happened).
3. Returns `count` (survivors including this hit) and `oldestInWindowMs` (survivors[0]).

The middleware turns that into HTTP: `RateLimit-Remaining = max(0, max - count)`,
`RateLimit-Reset = ceil((oldest + windowMs - now) / 1000)` — the real seconds until the
oldest hit ages out and frees a slot. Over limit (`count > max`) → 429 with the same
value as `Retry-After`, and crucially **no `next()`**. The store call is awaited and its
rejection routed with `.catch(next)`, so a backing-store outage becomes a normal error
response, never a hang.

**Why this beats fixed windows.** A fixed window is one counter that resets at a wall
clock boundary: send `max` at 11:00:59.9 and `max` at 11:01:00.1 and you've served `2×max`
in 200 ms — the counter reset in between. The log counts the *actual* requests in the
trailing `windowMs` regardless of where the boundary falls, so the limit holds
continuously. The sliding-proof test demonstrates exactly this: fill to `max`, advance
just far enough that only the oldest timestamp ages out, and precisely one more request
is admitted — not a whole fresh window.

**Pruning.** A key is only interesting while it has live timestamps. On each `hit` the
store opportunistically sweeps *other* keys whose entire log has aged out and deletes
them, so `size` tracks active traffic rather than every IP ever seen — and there's no
background timer to leak or to fight fake timers in tests.

## Key decisions & tradeoffs

- **Log vs sliding-window counter**: the log is *exact* but costs O(max) timestamps per
  active key. A sliding-window *counter* (weight the previous fixed window's count by
  overlap) is O(1) memory but approximate near boundaries. For strict correctness — the
  thing this exercise is about — the log is the honest choice; at massive scale you'd
  accept the counter's small error for the memory win.
- **Promise-based store interface**: in-memory doesn't need async, but Redis does, and
  the whole point is that the middleware is storage-agnostic. A Redis impl is
  `ZREMRANGEBYSCORE key 0 cutoff` + `ZADD key now now` + `ZCARD key` + `PEXPIRE`,
  ideally wrapped in a Lua script or `MULTI` so the read-modify-write is atomic across
  concurrent requests — the one correctness gap the single-process Map version doesn't
  have to worry about.
- **Sweep-on-hit pruning is O(active keys) per request.** Simple, deterministic, and
  bounded by live traffic. A production store offloads expiry to Redis key TTLs or a
  sharded reaper thread instead of paying the sweep on the request path; called out so
  it's a conscious tradeoff, not an oversight.
- **Over-limit hits are still logged**: this is true sliding-window-log behavior and it
  means sustained flooding keeps the window full — a client that keeps hammering stays
  blocked until it *stops* for long enough. Some designs deliberately *don't* count
  rejected requests (so a blocked client recovers faster); that's a policy choice worth
  naming.
- **Reset/Retry-After from the oldest hit**, not a flat `windowMs`, so the client is
  told the real wait — retrying earlier is pointless, retrying later wastes time.

## Complexity

- `hit`: amortized O(expired-in-key) for the drop + O(active keys) for the sweep.
- Memory: O(active keys × hits-per-window), bounded by `max` timestamps per key.

## What interviewers probe next

- *"Make it correct across N app servers."* — Move the log to Redis sorted sets and make
  the drop/add/count atomic (Lua/`MULTI`); the in-memory Map is per-process and would
  let a client get `N × max`.
- *"The sweep is O(keys) per request — fix it."* — Redis TTL per key, or a min-heap of
  next-expiry times so pruning is O(log n) and touches only keys that actually expired.
- *"Trim memory for huge `max`."* — Switch to the sliding-window-counter approximation,
  or a token bucket if you want burst allowance with O(1) state.
- *"Race between check and record?"* — In-process JS is single-threaded so the
  read-modify-write is atomic here; across processes it is not, which is why the Redis
  version needs a script. This is the first thing that breaks when you scale out.
