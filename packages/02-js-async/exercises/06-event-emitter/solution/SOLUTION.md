# Solution notes — Event Emitter

## Approach

The whole design hinges on one representation choice: the map stores
**registration records** (`{ listener, once }` — a fresh object per `on`/`once` call),
never bare functions.

- `Map<string | symbol, record[]>` — Map keys handle strings and symbols natively.
- **Unsubscribe** closes over its own record and splices it out by identity
  (`indexOf(record)`). Duplicate listeners are distinct records, so removing one can
  never touch the other, and calling the unsubscribe twice finds nothing the second
  time — idempotence for free, no `active` flag needed.
- **`off`** scans from the tail for the first record whose `.listener` matches — "most
  recently added match", and matching by the *original* listener works for `once` too
  because we never wrap the function.
- **`emit`** takes `records.slice()` up front and iterates the copy. That single line
  is the complete answer to every mid-emit mutation question: subscriptions and
  removals mutate the live array, the snapshot doesn't care.
- **`once`** is *removal-then-invoke*: before calling, the record is removed from the
  live array. A recursive `emit` of the same event takes a fresh snapshot that no
  longer contains it. If the removal finds nothing — the record was consumed by a
  nested emit or manually `off`'d mid-dispatch — the listener is **skipped**, keeping
  the at-most-once guarantee stronger than the raw snapshot rule.
- When a splice empties an array, the map **entry is deleted**. `listenerCount` and
  `eventNames()` read straight off the map, so "no empty-array leak" is observable.

## Key decisions & tradeoffs

- **Records vs wrapper functions for `once`**: the classic bug is wrapping the listener
  (`const wrap = (...a) => { off(); fn(...a) }`) — then `off(event, originalFn)` can't
  find it without a wrapper→original side-table. Records store the original listener,
  so matching just works.
- **Snapshot (Node) vs live-list (DOM `EventTarget`) semantics**: DOM honors mid-dispatch
  removal (`removeEventListener` prevents a pending call). We chose Node's model and
  documented it; the crime is not choosing.
- **Exception stops the dispatch**: Node lets a listener exception propagate out of
  `emit` and abandons the rest. The alternative — run all, aggregate into
  `AggregateError` — is defensible but changes `emit`'s contract; we match Node and the
  README says so explicitly.
- **`splice` on an array vs `Set`/linked list**: removal is O(n) in listener count, but
  listener lists are short in practice and arrays keep registration order trivially. A
  `Set` of records would give O(1) delete but needs order-preserving iteration care and
  wins nothing at realistic sizes.
- **`removeAllListeners()` during an emit** still lets snapshotted `on` listeners finish
  (they're in the copy) — consistent with the snapshot rule; `once` records skip because
  their removal "fails".

## Complexity

- `on`/`once`: O(1) amortized. `emit`: O(k) for k snapshotted listeners (+ O(k) copy).
- `off`/unsubscribe: O(k) scan/splice. `eventNames`: O(#events).
- Space: O(total registrations); no retained state for events with zero listeners.

## What interviewers probe next

- *"Why does an unheard `'error'` throw instead of returning `false`?"* — A failure
  event nobody listens to is a swallowed error; Node makes it crash loudly at the emit
  site so it's diagnosable. Returning `false` would make error loss silent and systemic.
- *"What if a listener is async and rejects?"* — `emit` is synchronous; an async
  listener's rejection is a floating promise the emitter never sees. Discuss
  `emitAsync` (await listeners serially or via `Promise.allSettled`) and why mixing the
  two models in one method is a trap.
- *"How would you add wildcard events or `prependListener`?"* — Wildcards need a second
  lookup path at emit time (exact + pattern buckets); `prependListener` is `unshift` on
  the records array — the record design doesn't change.
- *"Memory-leak detection?"* — Node warns past 10 listeners per event
  (`setMaxListeners`); the counterpart here would be a threshold check in `#add`. The
  deeper point: the empty-entry cleanup we do is the other half of leak hygiene for
  dynamically generated event names.
