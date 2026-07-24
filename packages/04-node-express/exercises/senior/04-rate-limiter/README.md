# 04 — Sliding-Window Rate Limiter

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: rate limiting algorithms, Express middleware, pluggable stores, fake timers, RateLimit headers

## Statement

Your API needs a rate limiter, and the naïve "fixed window" (a counter that resets on
the minute) has a known flaw: a client can send `max` requests at 11:00:59 and another
`max` at 11:01:00 — **2× the limit in one real second**, straddling the reset. You're
going to build the exact version instead: a **sliding-window log** that counts the
requests actually made in the trailing `windowMs`, so the limit holds across every
window boundary.

```ts
rateLimit(options: RateLimitOptions): RequestHandler

interface RateLimitOptions {
  windowMs: number
  max: number
  keyFn?: (req: Request) => string      // default: req.ip
  store?: RateLimitStore                // default: in-memory
}
```

The store is pluggable behind a small interface so the same middleware runs on a
single node (in-memory) or a fleet (Redis) — the interface is part of the exercise.

```ts
interface RateLimitStore {
  hit(key: string, now: number, windowMs: number): Promise<HitResult>
  readonly size: number   // number of tracked keys (for pruning assertions)
}
interface HitResult {
  count: number            // hits in [now - windowMs, now], including this one
  oldestInWindowMs: number // timestamp of the oldest hit still in the window
}
```

## Decision (record before you implement)

Before coding, choose your counting strategy — **fixed-window counter** vs **sliding-log**
— and record it in `DECISION.md`. This is not a free style choice: the suite includes a
sliding-proof test encoding the **boundary-burst** difference (a fixed-window counter
admits up to `2×max` across a window's span). The test grades the outcome; `DECISION.md`
is where you defend your pick. If you deliberately choose the counter, document the
accuracy you are trading away and why it is acceptable for your target — and expect the
sliding-proof test to mark exactly that gap.

## Requirements

1. `hit(key, now, windowMs)` records `now` for `key`, drops timestamps older than
   `now - windowMs` (strictly: `t <= now - windowMs` is out), and returns the count
   of hits remaining in the window plus the oldest surviving timestamp.
2. Under the limit (`count <= max`): call `next()` and set headers
   - `RateLimit-Limit`: `max`
   - `RateLimit-Remaining`: `max - count` (never negative)
   - `RateLimit-Reset`: **seconds until the oldest in-window hit leaves the window**,
     i.e. `ceil((oldest + windowMs - now) / 1000)`.
3. Over the limit (`count > max`): respond **429** with `Retry-After` (seconds, ceil —
   same value as Reset) and JSON `{ error: { message, status: 429 } }`, and do **not**
   call `next()`. The over-limit hit is still recorded (log semantics).
4. Keys are isolated: exhausting key A does not affect key B.
5. Old entries are pruned — memory is bounded by *active* keys, not total keys ever
   seen. A key whose every timestamp has aged out is removed, so `store.size` drops.
6. `keyFn` is configurable (e.g. a per-user header) and defaults to `req.ip`.
7. The default store is in-memory and self-contained; a Redis store would implement
   the same `RateLimitStore` interface.

## Edge cases you must handle

- Fill exactly to `max` → all allowed; the `(max+1)`th in the window → 429
- **Sliding proof**: fill to `max`, advance time so *only the oldest* hit expires →
  exactly one more request is allowed, then the next is 429 again
- `Retry-After` / `RateLimit-Reset` equals the ceil-seconds until the oldest hit ages
  out (not a fixed `windowMs`)
- `RateLimit-Remaining` clamps at 0, never negative, even when over limit
- Two different keys are independent counters
- After a full `windowMs` of inactivity, the key is pruned and `store.size` reflects it
- A custom `keyFn` (e.g. `X-User-Id` header) partitions independently of IP

## Constraints

- Sliding-window **log**, not fixed buckets and not an approximate token bucket — the
  README's boundary-burst argument must actually hold, and a test proves it.
- The store interface is `Promise`-based even for the in-memory impl (Redis is async).
- No unbounded memory: prune empty keys; expired timestamps within a key are dropped.
- No global mutable state — each `rateLimit(...)` gets its own store unless one is
  injected.

## Example

```ts
const app = express()
app.use(rateLimit({ windowMs: 60_000, max: 100 }))

// 100 requests in a minute → 200s with RateLimit-Remaining counting down
// the 101st within the same minute → 429 + Retry-After
// one request drops out of the trailing minute → exactly one more allowed
```

## Run

- `pnpm vitest run packages/04-node-express/exercises/senior/04-rate-limiter` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/senior/04-rate-limiter` verifies the reference.
