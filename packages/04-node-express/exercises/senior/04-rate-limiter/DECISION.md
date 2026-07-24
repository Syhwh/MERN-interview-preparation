# Decision record — senior/04 Rate Limiter

## The choice
How does the limiter count requests within the window?

- **Fixed-window counter** — one integer per key, reset at each window boundary.
- **Sliding-log** (or sliding-window) — track request timestamps (or weighted
  sub-windows) so the window moves continuously with time.

## What each optimizes for
**Fixed-window counter** optimizes for *memory and speed*: one number per key, O(1) per
request, trivial to reason about. Its cost is a real correctness weakness — the
**boundary burst**: a client can send `max` requests in the last instant of one window and
`max` more in the first instant of the next, admitting up to `2×max` across a window's
worth of time. For some limits (coarse abuse protection) that's fine; for others
(protecting a fragile downstream) it's a genuine hole.

**Sliding-log** optimizes for *accuracy*: the rate is honored across every moving window,
so the boundary burst is impossible. Its cost is memory (timestamps per key, pruned as
they age) and slightly more work per request.

## Your choice and why
<The decision, and the constraint that drove it. Note: this exercise's suite includes a
sliding-proof test that a fixed-window counter cannot pass — it encodes the boundary-burst
difference as a real correctness property, not a style preference. If you choose the
counter, you are choosing to trade that accuracy away; say why that trade is acceptable
for your target, and expect the test to document the gap.>

## What would change your mind
<What request-rate shape, downstream fragility, per-key cardinality (memory budget), or
accuracy requirement flips this?>

## What breaks first
<Under what conditions does your choice fail, and how would you notice — a thundering herd
at the window boundary? unbounded per-key memory under a key-cardinality attack?>
