# Solution notes — Async Pool

## Approach

One engine, two policies. `runPool` owns the mechanics both exports share:

1. **Hold the iterator, not the items.** `items[Symbol.iterator]()` is pulled with
   `.next()` inside the `launch()` loop — exactly one pull per free slot. A generator
   source therefore executes its (n+1)th `yield` only when a slot frees; memory is
   O(limit) in-flight state plus the results array.

2. **`launch()` is both the starter and the refiller.** It pulls while
   `active < limit`; every settlement calls `launch()` again. That single loop is
   what makes the pool slot-based instead of wave-based: when the first of two
   in-flight workers finishes, the loop immediately pulls one item — it never waits
   for the whole "batch".

3. **Uniform failure path.** The `worker(...)` call is wrapped in
   `try { Promise.resolve(worker(...)) } catch { Promise.reject(...) }`, so plain
   values, promises, async rejections, and synchronous throws all flow through the
   same `.then(onFulfilled, onRejected)` pair into one `settle(i, outcome)` funnel.

4. **Completion = `exhausted && active === 0`.** Counting *down* against the
   iterator's own `done` signal works for lazy sources with no length, and the empty
   input falls out for free (first pull is `done`, nothing active, resolve `[]`).

The two exports differ only in their `onSettled` policy: `asyncPool` writes
`results[i]` on fulfillment and, on rejection, rejects the outer promise and returns
`false` — which flips `halted` so no further pulls happen. `asyncPoolSettled` records
every outcome and always continues. Input order is free in both: the index is
captured per worker at launch time, and settlement order only decides *when* slots
are written, never *where*.

## Key decisions & tradeoffs

- **Fail-fast halts consumption, not observation.** After a failure, `halted` stops
  `launch()` from pulling — but the in-flight workers already have handlers attached
  from launch time, so their late rejections are handled (no `unhandledRejection`)
  and simply ignored by the `halted` guard in `settle`. Promises aren't cancellable;
  the honest contract is "no *new* work", which is what the tests pin down.
- **Synchronous `TypeError` for a bad `limit`.** `asyncPool(0, …)` is a bug at the
  call site, not an operational failure — rejecting instead would surface it far away
  at the first `await`, possibly swallowed by a `.catch` meant for network errors.
  (`Infinity` is rejected too: if you want "unbounded", you don't want this utility.)
- **Sparse `results[i] = value` writes** instead of `push`: settlement order can't
  scramble input order, with no sort and no index bookkeeping beyond the closure.
- **One engine + policy callbacks** over two near-identical functions: the
  bounded/lazy/ordered invariants live in exactly one place, and the diff between
  the two exports *is* their semantic difference — a rubric-friendly separation of
  mechanism from policy.

## Complexity

- Time: O(n) launches + O(1) bookkeeping per settlement.
- Space: O(limit) in-flight bookkeeping + O(n) results; the input itself is never
  materialized (crucial for generator-backed sources).
- Progress is purely settlement-driven — no timers, no polling loops.

## What interviewers probe next

- *"Why does one slow item not stall the others?"* — Because refill is per-slot:
  `settle → launch` reuses the freed slot immediately. The chunked
  `for (batch) await Promise.all(batch)` alternative serializes on each batch's
  slowest member — worth sketching the timeline difference.
- *"How would you support async iterables (`for await`)?"* — Track `iterator.next()`
  promises: pulls become awaited, and you must serialize `next()` calls (async
  iterators aren't safe to call concurrently). The slot logic is unchanged.
- *"How would you add cancellation?"* — Accept an `AbortSignal`: check
  `signal.aborted` in `launch()`, pass the signal through to workers so they can
  abort their own I/O, and reject with `signal.reason`. Distinguish "stop pulling"
  (free) from "cancel in-flight" (requires worker cooperation).
- *"What if the iterator itself throws mid-iteration?"* — `iterator.next()` throwing
  inside `launch()` propagates: synchronously on the first pull (before the promise
  exists) but from a microtask on refills. Routing pulls through the same
  try/reject funnel as workers makes both reject the pool — a good "what did you
  not handle?" discussion.
