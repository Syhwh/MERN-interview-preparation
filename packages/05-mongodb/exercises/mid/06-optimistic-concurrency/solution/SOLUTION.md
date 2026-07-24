# Solution notes — Optimistic Concurrency

## Approach

The whole exercise is one idea applied three times: **put your assumption in the filter**.
A single-document `updateOne` is atomic — the filter check and the modification happen as
one operation on the server — so a filter that encodes "the state I read" or "the state
the business rule requires" makes the write self-guarding. No session, no transaction.

1. **`updateIfVersion` is the primitive.** Filter `{ _id, version: expectedVersion }`,
   update `$set: fields` + `$inc: { version: 1 }`. `matchedCount === 1` is the atomic
   truth that the guard held; `newVersion` is `expectedVersion + 1` by derivation — the
   write either applied against exactly that version or not at all, so no read-back is
   needed. On `matchedCount === 0` the driver can't tell a stale version from a missing
   document (both are just "filter missed"), so a second **advisory** read
   (`countDocuments({ _id }, { limit: 1 })`) classifies the failure. That read is
   deliberately non-atomic with the write: a doc deleted in the window reports
   `not-found`, which the README pins as acceptable — either way the write didn't happen.
2. **`withRetry` is the loop.** Read → `mutate(fresh)` → guarded write; on
   `version-conflict`, go around with a **re-read and a re-mutate** — recomputing the
   patch from the rival's committed state is exactly what makes the rival's write survive.
   On success the post-image is reconstructed locally (`{ ...current, ...patch, version:
   newVersion }`): the guard proved the stored doc was exactly `current` when the write
   landed, so this is race-free where a read-back would not be.
3. **`reserveStock` shows when the version field is unnecessary.** The invariant
   ("never sell what you don't have") is expressible as a query predicate, so
   `{ stock: { $gte: qty } }` + `$inc: { stock: -qty }` is complete on its own. No
   counter, no retry, no way to oversell.

## Key decisions & tradeoffs

- **`$inc: { version: 1 }` instead of `$set`-ing a computed version.** `$inc` keeps the
  update valid even if the doc was patched by other guarded writers; the guard already
  fixes which version we're incrementing from, so both are equivalent here — but `$inc`
  states the intent ("consume one version") and survives refactors that loosen the filter.
- **Empty patch still writes.** `{ $set: {} }` is a server error, so the update collapses
  to `$inc` alone. Semantically an empty guarded write is a *version check that consumes
  the version* — useful as a fencing operation, and cheaper to allow than to forbid.
- **Repo-owned fields are rejected with `TypeError`, not silently stripped.** A caller
  smuggling `version: 42` through the patch is a programming error worth surfacing —
  silently dropping it would hide a misunderstanding of who owns the counter. Meanwhile
  `undefined`-valued keys are dropped (present-key semantics, same rule as basic-crud):
  "absent" and "explicitly undefined" must both mean "don't touch".
- **`mutate` may run once per attempt — that's why it must be pure.** The retry loop is
  the reason the contract demands purity: any side effect in `mutate` executes once per
  conflict, and any captured stale state defeats the re-read.
- **`reserveStock` returns one `false` for two causes.** Distinguishing "unknown sku"
  from "insufficient stock" would cost a second read on every failure, and the caller's
  next move (refuse the order) is identical. `updateIfVersion` pays for the second read
  because its two failure modes demand *different* reactions (retry vs give up).

## Complexity

- All three functions: O(log n) per attempt via the default `_id` index (the version /
  stock predicates filter the single doc the `_id` already selected).
- `withRetry`: worst case `maxAttempts` round-trip pairs under contention; expected
  attempts stay near 1 unless many writers hammer one document — which is the signal to
  redesign (e.g. `$inc` directly, or an event log) rather than raise `maxAttempts`.

## What interviewers probe next

- *"When do you actually need the transaction from senior/04?"* — When the invariant
  spans **documents**: debit account A and credit account B must commit together, and no
  single-document filter can guard both. Within one document, filter-guards are cheaper,
  lock-free, and don't require a replica set.
- *"Why is `matchedCount` the thing to check, not `modifiedCount`?"* — `matchedCount`
  reports the guard; `modifiedCount` can legitimately be 0 on a matched write whose
  `$set` was a no-op. Here `$inc` always modifies, but keying logic to the *guard* keeps
  the reasoning correct if the update ever becomes idempotent.
- *"What happens under heavy contention?"* — Optimistic concurrency assumes conflicts are
  rare; under sustained contention every loser costs a full read-mutate-write round trip.
  Alternatives: make the operation commutative (`$inc`, `$push`) so there is nothing to
  conflict over, shard the hot document, or queue writes through a single writer.
- *"Isn't the second read in `updateIfVersion` racy?"* — Yes, and pinned as such: it only
  labels a failure that has already happened. The guarantee that matters — no write on a
  stale version — was already delivered atomically by the first `updateOne`.
