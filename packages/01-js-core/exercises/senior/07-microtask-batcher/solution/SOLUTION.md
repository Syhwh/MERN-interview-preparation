# Solution notes — Microtask Batcher

## Approach

The whole design is one mutable slot and two small functions around it:

- **`pending`** — the batch currently accepting items (`items` plus one
  `{resolve, reject}` pair per caller), or `null`. The **first `add()` of a tick**
  creates it and schedules `queueMicrotask(() => dispatch(batch))`; every further
  `add()` before the stack unwinds just pushes into it. The batch boundary therefore
  *is* the microtask boundary — no flags, no counters, nothing to drift out of sync.

- **`dispatch(batch)`** — the single entry point to processing, guarded by
  `batch.completion === null`. Both the scheduled microtask and `flush()` funnel
  through it; whoever arrives first runs the batch and stores the completion
  promise, whoever arrives second gets that same promise back. Crucially, dispatch
  detaches the batch (`pending = null`) **before** invoking `processBatch`, which is
  the one line that makes mid-flight and reentrant `add()`s open a fresh batch.

- **`runBatch(batch)`** — awaits `processBatch(items)`, validates the contract
  (array, exact length) inside the *same* `try/catch` as the invocation, and settles
  every caller: `results[i]` → settler `i` on success, the same error to all on any
  failure. It never rejects — all outcomes flow through the per-item promises — so
  `flush()` can hand its return value straight to callers without creating a second,
  unhandled rejection path.

## Key decisions & tradeoffs

- **Microtask, not `setTimeout(…, 0)`**: a macrotask yields to rendering and I/O
  first, so events from *other* ticks could interleave into "the same batch" — and
  every same-tick caller would still wait a full event-loop turn. The microtask queue
  drains right after the current stack: exactly the coalescing window we mean, with
  minimum latency. (DataLoader's original Node implementation used
  `process.nextTick` for the same reason.)
- **Detach-before-invoke** over detach-after: if `pending` were cleared after
  `processBatch` settles, an `add()` during processing would join a batch whose
  items array was already handed to user code — a mutation-during-processing bug
  that surfaces as nondeterministic missing results.
- **`completion` doubles as the dispatch guard.** One field gives idempotence *and*
  the value `flush()` must return; a separate `dispatched` boolean would be a second
  thing to keep consistent.
- **`flush()` resolves even for a failed batch.** Item outcomes belong to the
  `add()` promises; making `flush()` also reject would double-report every error and
  force every flush caller to add a `catch` for rejections they already handle
  elsewhere.
- **Length validation is not paranoia**: off-by-one results silently shift every
  subsequent caller's answer to the wrong caller — arguably worse than an outage.
  Failing the whole batch loudly, with counts in the message, is the safe contract.

## Complexity

- `add()`: O(1). Processing: O(n) settles per batch of n items.
- Memory: O(n) per in-flight batch; the batch object becomes garbage as soon as its
  settlers run — nothing accumulates across batches.

## What interviewers probe next

- *"Why does `await Promise.resolve()` in the test guarantee the batch already
  dispatched?"* — FIFO microtask queue: the first `add()` enqueued the dispatch
  microtask *before* the `await` enqueued the test's continuation, so the dispatch
  runs first. Being able to order microtasks on paper is the core skill here.
- *"How would you add a `maxBatchSize`?"* — When `items.length` hits the cap,
  dispatch immediately (flush semantics) and let the next `add()` open a new batch;
  the scheduled microtask for the capped batch is already idempotent thanks to the
  dispatch guard.
- *"Per-item errors instead of all-or-nothing?"* — Let `processBatch` return
  `Error` instances (or a `{status, value}` union) per slot and reject only those
  settlers — DataLoader does exactly this.
- *"What about caching / request deduplication?"* — Same-key `add()`s can share one
  settler list (a `Map<key, promise>` in front of the queue). That's the second half
  of DataLoader; worth mentioning it's a separate concern layered on top, not woven
  into the batching core.
