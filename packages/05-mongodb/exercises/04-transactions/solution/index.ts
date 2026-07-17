import { MongoServerError } from 'mongodb'
import type { Collection, Db, MongoClient } from 'mongodb'

export interface AccountDoc {
  _id: string
  balanceCents: number
}

export interface TransferDoc {
  /** The client-generated idempotency key. */
  _id: string
  from: string
  to: string
  amountCents: number
  at: Date
}

export interface TransferInput {
  transferId: string
  from: string
  to: string
  amountCents: number
}

export interface TransferResult {
  /** true when this call moved money; false when the transferId was already applied. */
  applied: boolean
}

/** The source account lacked the funds (or does not exist). */
export class InsufficientFundsError extends Error {
  readonly from: string
  readonly amountCents: number
  constructor(from: string, amountCents: number) {
    super(`Account "${from}" has insufficient funds for ${amountCents} cents`)
    this.name = 'InsufficientFundsError'
    this.from = from
    this.amountCents = amountCents
  }
}

/** A referenced account does not exist. */
export class AccountNotFoundError extends Error {
  readonly accountId: string
  constructor(accountId: string) {
    super(`Account "${accountId}" does not exist`)
    this.name = 'AccountNotFoundError'
    this.accountId = accountId
  }
}

const DUPLICATE_KEY = 11000

function isDuplicateKey(err: unknown): boolean {
  return err instanceof MongoServerError && err.code === DUPLICATE_KEY
}

/**
 * Internal sentinel: thrown to abort the transaction on an idempotent replay, then
 * caught OUTSIDE withTransaction. Aborting (rather than committing an errored txn)
 * keeps the "nothing persists" guarantee airtight.
 */
class AlreadyApplied extends Error {}

/**
 * Atomically move `amountCents` from `from` to `to`, keyed by `transferId` for
 * idempotency. See README for the full contract.
 */
export async function transferFunds(
  client: MongoClient,
  input: TransferInput,
): Promise<TransferResult> {
  const { transferId, from, to, amountCents } = input

  // Cheap invariants first — never open a session for a request that can't be valid.
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new RangeError(`amountCents must be a positive integer, got ${amountCents}`)
  }
  if (from === to) {
    throw new RangeError(`from and to must differ (both "${from}")`)
  }

  const db = client.db()
  const accounts: Collection<AccountDoc> = db.collection('accounts')
  const transfers: Collection<TransferDoc> = db.collection('transfers')

  const session = client.startSession()
  try {
    await session.withTransaction(async () => {
      // 1. Idempotency gate: the unique _id makes a replayed transferId collide
      //    BEFORE any balance moves. This is also the transaction's first write, so
      //    the callback is safe to re-run on a transient (WriteConflict) retry.
      try {
        await transfers.insertOne(
          { _id: transferId, from, to, amountCents, at: new Date() },
          { session },
        )
      } catch (err) {
        if (isDuplicateKey(err)) throw new AlreadyApplied()
        throw err
      }

      // 2. Guarded debit: the $gte predicate lives in the FILTER, so the check and the
      //    decrement are one atomic op — no interleaving can overdraw the account.
      const debit = await accounts.updateOne(
        { _id: from, balanceCents: { $gte: amountCents } },
        { $inc: { balanceCents: -amountCents } },
        { session },
      )
      if (debit.matchedCount === 0) throw new InsufficientFundsError(from, amountCents)

      // 3. Credit the destination; a missing account aborts everything above.
      const credit = await accounts.updateOne(
        { _id: to },
        { $inc: { balanceCents: amountCents } },
        { session },
      )
      if (credit.matchedCount === 0) throw new AccountNotFoundError(to)
    })
    // withTransaction commits with write concern 'majority' — an acknowledged transfer
    // survives a primary failover.
    return { applied: true }
  } catch (err) {
    if (err instanceof AlreadyApplied) return { applied: false }
    throw err
  } finally {
    await session.endSession()
  }
}

/** Current balances for the requested account ids (missing ids omitted). */
export async function getBalances(db: Db, ids: string[]): Promise<Record<string, number>> {
  const docs = await db
    .collection<AccountDoc>('accounts')
    .find({ _id: { $in: ids } })
    .toArray()
  const balances: Record<string, number> = {}
  for (const doc of docs) balances[doc._id] = doc.balanceCents
  return balances
}
