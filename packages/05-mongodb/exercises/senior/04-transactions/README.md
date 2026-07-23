# 04 — Idempotent Transfers with Transactions

**Difficulty**: Staff-adjacent · **Time box**: 75 min · **Topics**: multi-document transactions, idempotency keys, guarded updates, concurrency invariants, write concern

## Statement

You're building the money-movement core of a ledger. Transferring funds touches two
accounts and must be **all-or-nothing**: a debit without its matching credit is lost
money, and a double-applied transfer is invented money. On top of atomicity you need
**idempotency** — the caller retries on any network hiccup, so the same `transferId` must
move the money exactly once no matter how many times it arrives.

Transactions require a replica set, so the tests spin up a single-node
`MongoMemoryReplSet`. Two collections:

```ts
// accounts:  { _id: string, balanceCents: number }   // integer cents
// transfers: { _id: string /* = transferId */, from, to, amountCents, at: Date }
```

Implement `transferFunds(client, { transferId, from, to, amountCents })`. All three writes
run inside one `session.withTransaction(...)`:

1. **Idempotency first** — insert the transfer record keyed by `transferId`. If it already
   exists (duplicate `_id`, error 11000), the transfer was already applied: return
   `{ applied: false }` and touch no balances.
2. **Guarded debit** — decrement the source balance with a single conditional update. If
   the source lacks funds (or doesn't exist): throw `InsufficientFundsError`, which aborts
   the whole transaction — nothing persists, not even the transfer record.
3. **Credit** — increment the destination balance. If it doesn't exist, throw
   `AccountNotFoundError` and abort.

Validate **before any I/O**: `amountCents` must be a positive integer, and `from !== to`.

## Requirements

1. `transferFunds(client, input)` → `{ applied: true }` on success, `{ applied: false }`
   when `transferId` was already used. Runs inside `session.withTransaction`.
2. The idempotency insert is the transaction's first write; a duplicate `transferId`
   short-circuits to `{ applied: false }` with balances **unchanged**.
3. The debit is a single **guarded** `updateOne` (balance predicate in the filter, not a
   read-then-write). Insufficient funds → `InsufficientFundsError`, transaction aborts,
   **nothing** persists (balances and the `transfers` collection are both untouched).
4. A missing destination account → `AccountNotFoundError`, transaction aborts.
5. Reject invalid input **before** opening a transaction: non-integer / zero / negative
   `amountCents`, or `from === to` → a thrown `Error` (a `RangeError` is fine), no writes.
6. `getBalances(db, ids)` → `Record<string, number>` of the requested account balances
   (missing ids simply absent).

## Edge cases you must handle

- The same `transferId` submitted twice → the money moves exactly once; the second call
  returns `{ applied: false }` and is a complete no-op
- Insufficient funds leaves **both** collections exactly as they were
- Destination account missing → abort, source not debited
- `amountCents` of `0`, `-100`, or `10.5` → rejected before any transaction
- `from === to` → rejected before any transaction
- **Concurrency**: many transfers racing on one source account never overdraw it and
  never lose or invent a cent

## Constraints

- Strict TypeScript; `mongodb` v6 sessions/transactions.
- The debit MUST be a guarded conditional update — no `findOne` then `updateOne` (that
  race is the whole point).
- One `withTransaction` per call; let it handle `TransientTransactionError` retries — do
  not hand-roll a retry loop.
- No floating-point money — everything is integer cents.
- `src/` receives a connected `MongoClient` — it never creates the replica set.

## Example

```ts
await transferFunds(client, { transferId: 't1', from: 'A', to: 'B', amountCents: 500 })
// → { applied: true }   A: -500, B: +500

await transferFunds(client, { transferId: 't1', from: 'A', to: 'B', amountCents: 500 })
// → { applied: false }  (idempotent replay — no second debit)

await transferFunds(client, { transferId: 't2', from: 'A', to: 'B', amountCents: 999_999 })
// → throws InsufficientFundsError; A and B unchanged, no 't2' record written
```

## Run

- `pnpm vitest run packages/05-mongodb/exercises/senior/04-transactions` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/05-mongodb/exercises/senior/04-transactions` verifies the reference.
- The first run downloads a MongoDB binary for `mongodb-memory-server` (~100 MB) — give
  it a couple of minutes; the replica-set variant used here can take a little longer to
  start on the first run.
