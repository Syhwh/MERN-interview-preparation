import { MongoClient } from 'mongodb'
import type { Collection, Db } from 'mongodb'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  AccountNotFoundError,
  getBalances,
  InsufficientFundsError,
  transferFunds,
} from '../src/index.js'
import type { AccountDoc, TransferDoc } from '../src/index.js'

let replset: MongoMemoryReplSet
let client: MongoClient
let db: Db
let accounts: Collection<AccountDoc>
let transfers: Collection<TransferDoc>

beforeAll(async () => {
  // Transactions require a replica set; one node is enough for the exercise.
  replset = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  // The db name lives in the connection string, so transferFunds (which only
  // receives the client) and this test operate on the same default database.
  client = new MongoClient(replset.getUri('bank'))
  await client.connect()
  db = client.db()
  accounts = db.collection<AccountDoc>('accounts')
  transfers = db.collection<TransferDoc>('transfers')
}, 120_000)

afterAll(async () => {
  await client.close()
  await replset.stop()
})

beforeEach(async () => {
  await accounts.deleteMany({})
  await transfers.deleteMany({})
  await accounts.insertMany([
    { _id: 'A', balanceCents: 10_000 },
    { _id: 'B', balanceCents: 0 },
    { _id: 'C', balanceCents: 0 },
  ])
})

describe('transferFunds — normal cases', () => {
  it('moves funds and records the transfer', async () => {
    await expect(
      transferFunds(client, { transferId: 't1', from: 'A', to: 'B', amountCents: 500 }),
    ).resolves.toEqual({ applied: true })

    await expect(getBalances(db, ['A', 'B'])).resolves.toEqual({ A: 9_500, B: 500 })
    await expect(transfers.countDocuments()).resolves.toBe(1)
    const record = await transfers.findOne({ _id: 't1' })
    expect(record).toMatchObject({ from: 'A', to: 'B', amountCents: 500 })
    expect(record?.at).toBeInstanceOf(Date)
  })

  it('getBalances returns only the requested, existing accounts', async () => {
    await expect(getBalances(db, ['A', 'B', 'C', 'ghost'])).resolves.toEqual({
      A: 10_000,
      B: 0,
      C: 0,
    })
    await expect(getBalances(db, ['C'])).resolves.toEqual({ C: 0 })
  })

  it('supports several sequential transfers', async () => {
    await transferFunds(client, { transferId: 't1', from: 'A', to: 'B', amountCents: 500 })
    await transferFunds(client, { transferId: 't2', from: 'A', to: 'C', amountCents: 1_500 })
    await transferFunds(client, { transferId: 't3', from: 'B', to: 'C', amountCents: 200 })
    await expect(getBalances(db, ['A', 'B', 'C'])).resolves.toEqual({
      A: 8_000,
      B: 300,
      C: 1_700,
    })
  })
})

describe('transferFunds — edge cases', () => {
  it('is idempotent: the same transferId applies exactly once', async () => {
    const first = await transferFunds(client, {
      transferId: 'dup',
      from: 'A',
      to: 'B',
      amountCents: 500,
    })
    const second = await transferFunds(client, {
      transferId: 'dup',
      from: 'A',
      to: 'B',
      amountCents: 500,
    })
    expect(first).toEqual({ applied: true })
    expect(second).toEqual({ applied: false })

    // Money moved once; the replay was a complete no-op.
    await expect(getBalances(db, ['A', 'B'])).resolves.toEqual({ A: 9_500, B: 500 })
    await expect(transfers.countDocuments()).resolves.toBe(1)
  })

  it('insufficient funds aborts: both collections stay untouched', async () => {
    await expect(
      transferFunds(client, { transferId: 'big', from: 'A', to: 'B', amountCents: 10_001 }),
    ).rejects.toBeInstanceOf(InsufficientFundsError)

    await expect(getBalances(db, ['A', 'B'])).resolves.toEqual({ A: 10_000, B: 0 })
    // The idempotency record was rolled back with the debit — nothing persisted.
    await expect(transfers.countDocuments()).resolves.toBe(0)
  })

  it('a missing destination account aborts and leaves the source undebited', async () => {
    await expect(
      transferFunds(client, { transferId: 'nodst', from: 'A', to: 'ghost', amountCents: 500 }),
    ).rejects.toBeInstanceOf(AccountNotFoundError)

    await expect(getBalances(db, ['A'])).resolves.toEqual({ A: 10_000 })
    await expect(transfers.countDocuments()).resolves.toBe(0)
  })

  it('rejects invalid amounts before opening a transaction', async () => {
    for (const bad of [0, -100, 10.5, Number.NaN]) {
      await expect(
        transferFunds(client, { transferId: `bad-${bad}`, from: 'A', to: 'B', amountCents: bad }),
      ).rejects.toBeInstanceOf(Error)
    }
    // No writes happened.
    await expect(getBalances(db, ['A', 'B'])).resolves.toEqual({ A: 10_000, B: 0 })
    await expect(transfers.countDocuments()).resolves.toBe(0)
  })

  it('rejects a transfer to the same account before opening a transaction', async () => {
    await expect(
      transferFunds(client, { transferId: 'self', from: 'A', to: 'A', amountCents: 100 }),
    ).rejects.toBeInstanceOf(Error)
    await expect(getBalances(db, ['A'])).resolves.toEqual({ A: 10_000 })
    await expect(transfers.countDocuments()).resolves.toBe(0)
  })

  it('CONCURRENCY: 20 racing transfers preserve the invariant exactly', async () => {
    // 10 transfers A→B and 10 A→C, all 500 cents, interleaved, unique ids.
    // A can fund only 20 of these (10000 / 500), but we fire exactly 20 → all should
    // succeed; the guarded update guarantees A never goes negative regardless.
    const ops = Array.from({ length: 20 }, (_, i) => {
      const to = i % 2 === 0 ? 'B' : 'C'
      return transferFunds(client, {
        transferId: `race-${i}`,
        from: 'A',
        to,
        amountCents: 500,
      })
    })

    const settled = await Promise.allSettled(ops)
    const fulfilled = settled.filter(
      (r): r is PromiseFulfilledResult<{ applied: boolean }> =>
        r.status === 'fulfilled' && r.value.applied,
    )

    const balances = await getBalances(db, ['A', 'B', 'C'])

    // Invariant 1: total across accounts is conserved exactly.
    expect(balances.A! + balances.B! + balances.C!).toBe(10_000)
    // Invariant 2: the source never overdrew.
    expect(balances.A!).toBeGreaterThanOrEqual(0)
    // Invariant 3: money actually moved equals fulfilled transfers × 500.
    const moved = 10_000 - balances.A!
    expect(moved).toBe(fulfilled.length * 500)
    // Invariant 4: exactly one transfer record per fulfilled transfer.
    await expect(transfers.countDocuments()).resolves.toBe(fulfilled.length)
  })

  it('CONCURRENCY: over-subscribed source never goes negative', async () => {
    // A holds 10000; fire 30 transfers of 500 (need 15000). At most 20 can succeed.
    const ops = Array.from({ length: 30 }, (_, i) =>
      transferFunds(client, {
        transferId: `over-${i}`,
        from: 'A',
        to: 'B',
        amountCents: 500,
      }).catch((err: unknown) => {
        // InsufficientFunds is the expected loser outcome; rethrow anything else.
        if (err instanceof InsufficientFundsError) return { applied: false }
        throw err
      }),
    )

    const results = await Promise.all(ops)
    const applied = results.filter((r) => r.applied).length
    const balances = await getBalances(db, ['A', 'B'])

    expect(applied).toBe(20) // exactly 10000 / 500
    expect(balances.A).toBe(0)
    expect(balances.B).toBe(10_000)
    expect(balances.A! + balances.B!).toBe(10_000)
    await expect(transfers.countDocuments()).resolves.toBe(20)
  })
})
