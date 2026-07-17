# Solution notes — Stack, Queue, and MinStack

## Approach

### Stack
A thin wrapper over an array: `push`/`pop` at the end are already O(1) in JS, `peek` reads
the last slot, `size`/`isEmpty` derive from `length`. Reads on an empty stack return
`undefined` because `[].pop()` and `arr[-1]` already do — no special-casing needed.

### Queue — two stacks (inbox / outbox)
The naive queue uses `array.shift()`, which is **O(n)** because every remaining element
shifts down one index. Instead, keep two arrays:

- `enqueue` pushes onto `#inbox` (O(1)).
- `dequeue`/`peek` read from `#outbox`. When `#outbox` is empty, `#transfer` pops the
  entire `#inbox` into `#outbox`, reversing it so the oldest element ends up on top.

The amortized argument: each element is moved from inbox to outbox **exactly once** in its
lifetime. A single `dequeue` might trigger an O(k) transfer, but that cost is spread across
the k dequeues that follow — so N operations cost O(N) total, i.e. **O(1) amortized** per
call. (A moving head-index over one array is the other classic option; it's O(1) per op but
either leaks memory as the head advances or needs periodic compaction.)

### MinStack — parallel min stack
Alongside the value stack, keep `#mins` where `#mins[i]` holds the minimum of
`items[0..i]`. On `push`, store `min(value, currentMin)`; on `pop`, pop both. `getMin` is
then a single O(1) read of the top of `#mins`.

This handles **duplicate minima** for free: if the min `1` was pushed twice, both entries
in `#mins` are `1`, so popping one still leaves `1` on top. A tighter variant keeps a
*strictly-decreasing* min stack (only push when `value <= currentMin`), saving space but
requiring careful `==` bookkeeping on pop — the parallel-stack version trades O(n) extra
space for zero edge-case risk, a good default.

## Key decisions & tradeoffs

- **Two-stack queue over `shift()`**: O(1) amortized vs O(n) per dequeue — the difference
  between linear and quadratic in a drain loop.
- **Parallel min stack over recomputing**: `getMin` must not scan; storing the running min
  per element keeps it O(1) and dodges the duplicate-min trap.
- **`undefined` over throwing on empty reads**: matches `Array.prototype.pop` and keeps the
  API total; callers guard with `isEmpty()` when they care.
- **Private fields**: internal arrays can't be mutated out from under the invariants.

## Complexity

| structure | op | cost |
|-----------|----|------|
| Stack | push/pop/peek/size | O(1) |
| Queue | enqueue | O(1) |
| Queue | dequeue/peek | O(1) amortized (O(n) worst-case on a transfer) |
| MinStack | push/pop/peek/getMin | O(1) |

MinStack uses O(n) extra space for the min stack.

## What interviewers probe next

- *"Why not `array.shift()` for the queue?"* — It's O(n): every element re-indexes. Two
  stacks (or a head pointer) make dequeue amortized O(1).
- *"Prove the queue is amortized O(1)."* — Each element is transferred inbox→outbox at most
  once, so total transfer work over N ops is O(N).
- *"MinStack in O(1) space?"* — Store deltas relative to the current min, or a
  strictly-decreasing min stack; both cut space but add pop-time bookkeeping.
- *"What about a min *queue*?"* — Harder; use a monotonic deque, or the "two min-stacks"
  trick applied to the two-stack queue so the min survives the transfer.
