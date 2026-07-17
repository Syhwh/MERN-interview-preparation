# Solution notes — Idempotent Transfers with Transactions

## Approach

One `session.withTransaction` wraps three writes, ordered so that correctness falls out
of the ordering:

1. **Idempotency insert first.** The `transfers` document is keyed by `transferId` as its
   `_id`. Inserting it before touching any balance means a replayed transfer collides on
   the unique `_id` (error 11000) *before* money moves. On that collision we throw an
   internal `AlreadyApplied` sentinel, caught **outside** `withTransaction`, and return
   `{ applied: false }`. Throwing (rather than catching-and-committing) aborts the
   transaction, so a replay is guaranteed to persist nothing.
2. **Guarded debit.** `updateOne({ _id: from, balanceCents: { $gte: amountCents } }, { $inc: { balanceCents: -amountCents } })`. The balance check is *in the filter*, so the
   read and the decrement are a single atomic operation. `matchedCount === 0` means the
   predicate failed → `InsufficientFundsError`, which propagates out and aborts.
3. **Credit.** `$inc` the destination; `matchedCount === 0` → `AccountNotFoundError`,
   abort.

Cheap invariants (`amountCents` a positive integer, `from !== to`) are validated before a
session is even opened.

## Key decisions & tradeoffs

### Guarded update beats read-then-write
The tempting version — `findOne` the balance, check it in JS, then `updateOne` — has a
race even *inside* a transaction: two concurrent transactions both read 10000, both
decide 500 is affordable, and under snapshot isolation the second to commit hits a
**WriteConflict**. That's recoverable, but the logic is doing the database's job badly.
The guarded `$inc` folds the check into the write: the `$gte` filter either matches (and
atomically decrements) or doesn't (and we abort). No read result can go stale between the
check and the write, because there is no gap.

### `withTransaction` owns the retry — so the body must be replay-safe
`withTransaction` automatically re-runs the callback on `TransientTransactionError`
(WriteConflict is the common one here) and on `UnknownTransactionCommitResult`. That only
works because the callback is **idempotent by construction**: on a retry the previous
attempt was rolled back, so re-inserting the transfer and re-applying the `$inc`s starts
from the same clean state. Hand-rolling a retry loop would duplicate this and get the
abort/backoff semantics subtly wrong.

### Write concern: majority
`withTransaction` commits with `w: majority` by default. An acknowledged transfer has been
replicated to a majority of the set, so it survives a primary failover — the money doesn't
un-move because a node died. The tradeoff is commit latency; for a ledger that's the
correct default, not a tunable.

### Sentinel over "commit an empty transaction"
Catching the 11000 inside the callback and returning normally would commit a transaction
that had a failed write. Aborting via the sentinel is cleaner and keeps the invariant
("a replay persists nothing") independent of how the server treats a post-error commit.

## Complexity

- Each transfer: three indexed `_id` operations inside one transaction — O(log n) each,
  plus commit latency. Contention on a hot source account serializes via WriteConflict
  retries, so throughput on a single account is bounded by commit round-trips.

## What interviewers probe next

- *"Why insert the transfer first, not last?"* — It's the concurrency gate. Last, and two
  concurrent replays could both debit before either records the transfer. First, the
  unique `_id` rejects the replay before any balance moves.
- *"What actually happens on a WriteConflict under your 20-way race?"* — The losing
  transaction aborts and `withTransaction` retries the whole callback; the re-inserted
  transfer and re-applied debit run against the post-commit state. Net effect: all 20
  serialize correctly, A lands at exactly 0, no cent lost or invented.
- *"Is the guarded update enough without a transaction?"* — For a single debit, yes —
  `$inc` with a `$gte` filter is atomic on one document. The transaction is needed because
  debit + credit + idempotency record must commit or roll back *together*.
- *"How do you expire idempotency keys?"* — A TTL index on `at` (e.g. 24–72h). The window
  must exceed the client's maximum retry horizon, or a late retry re-applies the transfer.
- *"Could you avoid transactions with a single-document design?"* — Model the ledger as
  append-only entries and compute balances by aggregation, or co-locate both legs in one
  document. Both trade the two-account transaction for a different modeling cost.
