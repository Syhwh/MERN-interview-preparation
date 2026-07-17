import type { Db, MongoClient } from 'mongodb'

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

/**
 * Atomically move `amountCents` from `from` to `to`, keyed by `transferId` for
 * idempotency. See README for the full contract.
 */
export async function transferFunds(
  client: MongoClient,
  input: TransferInput,
): Promise<TransferResult> {
  throw new Error('Not implemented')
}

/** Current balances for the requested account ids (missing ids omitted). */
export async function getBalances(db: Db, ids: string[]): Promise<Record<string, number>> {
  throw new Error('Not implemented')
}
