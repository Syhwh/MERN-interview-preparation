# Solution notes — createLoader (mini DataLoader)

## Approach

Keep one open `batch` of `{ ids, entries }`. The **first** `load` of a tick opens the
batch and schedules a `queueMicrotask` that closes it (`batch = null`) and dispatches.
Every subsequent `load` in the same synchronous run joins that open batch. When the
microtask fires, `batchFn(ids)` runs once and each caller is resolved with the value at
its index. Loads in a *later* tick find `batch === null` and start a fresh batch.

## Key decisions & tradeoffs

- **Microtask coalescing (`queueMicrotask`)** is what makes "same tick → one batch" work:
  all synchronous `load` calls run before the microtask, so they accumulate; an `await`
  between calls lets the batch flush and the next one open. This is the DataLoader trick.
- **Close the batch synchronously inside the microtask** (`batch = null` first) so a
  `load` triggered by the dispatch itself opens a new batch rather than mutating one that
  is already being sent.
- **Index alignment is the contract.** `batchFn` returns values positionally; resolving
  `entries[i]` with `results[i]` is the whole coupling. A wrong-length result is a broken
  contract, so **every** caller in that batch rejects — silently resolving some with
  `undefined` would hide the bug.
- **Normalize sync/async `batchFn`** via `Promise.resolve().then(() => batchFn(ids))`, so a
  synchronous throw becomes a rejection routed to all callers.
- **Reject-all on `batchFn` rejection** — one failed batch fails its whole cohort; there is
  no per-id error channel in this mini version (real DataLoader allows per-key `Error`
  values in the result array).

## Complexity

- O(n) per batch over the ids; one `batchFn` invocation per tick with pending loads.

## What interviewers probe next

- *"Microtask vs `setTimeout(0)` batching?"* — Microtask batches within the same tick (no
  macrotask delay); `setTimeout` would coalesce across more work but adds latency.
- *"Per-key errors?"* — Real DataLoader lets `batchFn` return `Error` instances at specific
  indices to reject only those keys; here a batch fails atomically.
- *"Caching?"* — DataLoader also memoizes by key across ticks; this version batches only.
  Layering a per-key cache on top is the natural extension.
- *"What if `batchFn` returns fewer results than ids?"* — Rejecting all is deliberate: a
  length mismatch means the positional contract is violated and results can't be trusted.
