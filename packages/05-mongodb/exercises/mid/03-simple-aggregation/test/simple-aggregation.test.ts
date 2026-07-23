import { Collection, MongoClient } from 'mongodb'
import type { Db } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { monthlyRevenue, totalsByCategory } from '../src/index.js'
import type { Order } from '../src/index.js'

// Fixed seed. Only 'paid' orders count; 'pending'/'cancelled' are excluded everywhere.
//  id | category    | amount | status    | createdAt (UTC)
//  ---+-------------+--------+-----------+-----------------
//   1 | books       |     10 | paid      | 2026-01-15
//   2 | books       |     20 | paid      | 2026-01-20
//   3 | electronics |    100 | paid      | 2026-01-10
//   4 | electronics |    200 | pending   | 2026-02-05   (excluded)
//   5 | electronics |     50 | paid      | 2026-02-12
//   6 | toys        |     30 | cancelled | 2026-01-25   (excluded — toys has NO paid order)
//   7 | books       |     30 | paid      | 2026-02-03
const SEED: Order[] = [
  { _id: 1, category: 'books', amount: 10, status: 'paid', createdAt: new Date('2026-01-15T12:00:00Z') },
  { _id: 2, category: 'books', amount: 20, status: 'paid', createdAt: new Date('2026-01-20T12:00:00Z') },
  { _id: 3, category: 'electronics', amount: 100, status: 'paid', createdAt: new Date('2026-01-10T12:00:00Z') },
  { _id: 4, category: 'electronics', amount: 200, status: 'pending', createdAt: new Date('2026-02-05T12:00:00Z') },
  { _id: 5, category: 'electronics', amount: 50, status: 'paid', createdAt: new Date('2026-02-12T12:00:00Z') },
  { _id: 6, category: 'toys', amount: 30, status: 'cancelled', createdAt: new Date('2026-01-25T12:00:00Z') },
  { _id: 7, category: 'books', amount: 30, status: 'paid', createdAt: new Date('2026-02-03T12:00:00Z') },
]

let server: MongoMemoryServer
let client: MongoClient
let db: Db
let coll: Collection<Order>

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  db = client.db('agg-exercise')
})

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await db.dropDatabase()
  coll = db.collection<Order>('orders')
  await coll.insertMany(SEED.map((o) => ({ ...o })))
})

afterEach(() => {
  vi.restoreAllMocks()
})

/**
 * Runs `fn` with spies on the driver's Collection prototype and asserts the
 * README constraint: exactly one aggregate() call, and no find() — the rollup
 * must happen in a single aggregation pipeline, not by fetching documents and
 * reducing them in JS.
 */
async function expectSinglePipeline<T>(fn: () => Promise<T>): Promise<T> {
  const aggregateSpy = vi.spyOn(Collection.prototype, 'aggregate')
  const findSpy = vi.spyOn(Collection.prototype, 'find')
  try {
    const result = await fn()
    expect(aggregateSpy, 'must issue exactly one aggregation pipeline').toHaveBeenCalledTimes(1)
    expect(findSpy, 'must not fetch documents with find() and reduce in JS').not.toHaveBeenCalled()
    return result
  } finally {
    aggregateSpy.mockRestore()
    findSpy.mockRestore()
  }
}

describe('simple-aggregation — normal cases', () => {
  it('totalsByCategory rolls up paid orders, sorted by total desc', async () => {
    // books paid: 10+20+30 = 60 (count 3, avg 20)
    // electronics paid: 100+50 = 150 (count 2, avg 75)  [the 200 pending is excluded]
    // toys: only a cancelled order → absent
    const rows = await totalsByCategory(coll)
    expect(rows).toEqual([
      { category: 'electronics', count: 2, total: 150, avg: 75 },
      { category: 'books', count: 3, total: 60, avg: 20 },
    ])
  })

  it('monthlyRevenue sums paid amounts per month, sorted by month asc', async () => {
    // 2026-01 paid: 10 + 20 + 100 = 130
    // 2026-02 paid: 50 + 30 = 80   [the 200 pending in Feb is excluded]
    const rows = await monthlyRevenue(coll)
    expect(rows).toEqual([
      { month: '2026-01', total: 130 },
      { month: '2026-02', total: 80 },
    ])
  })
})

describe('simple-aggregation — edge cases', () => {
  it('totalsByCategory excludes categories with no paid orders', async () => {
    const rows = await totalsByCategory(coll)
    expect(rows.map((r) => r.category)).not.toContain('toys')
  })

  it('totalsByCategory returns [] when there are no paid orders', async () => {
    await coll.updateMany({}, { $set: { status: 'cancelled' } })
    await expect(totalsByCategory(coll)).resolves.toEqual([])
  })

  it('monthlyRevenue returns [] when there are no paid orders', async () => {
    await coll.updateMany({}, { $set: { status: 'pending' } })
    await expect(monthlyRevenue(coll)).resolves.toEqual([])
  })

  it('output rows carry no _id key', async () => {
    const cats = await totalsByCategory(coll)
    const months = await monthlyRevenue(coll)
    for (const row of [...cats, ...months]) {
      expect(row).not.toHaveProperty('_id')
    }
  })

  it('totalsByCategory breaks equal totals by category ascending', async () => {
    await coll.deleteMany({})
    // zebra is inserted FIRST so natural order alone cannot produce the
    // documented tie-break; alpha and zebra tie at total 50.
    await coll.insertMany([
      { _id: 1, category: 'zebra', amount: 50, status: 'paid', createdAt: new Date('2026-01-05T12:00:00Z') },
      { _id: 2, category: 'alpha', amount: 30, status: 'paid', createdAt: new Date('2026-01-06T12:00:00Z') },
      { _id: 3, category: 'alpha', amount: 20, status: 'paid', createdAt: new Date('2026-01-07T12:00:00Z') },
      { _id: 4, category: 'mango', amount: 60, status: 'paid', createdAt: new Date('2026-01-08T12:00:00Z') },
    ])
    await expect(totalsByCategory(coll)).resolves.toEqual([
      { category: 'mango', count: 1, total: 60, avg: 60 },
      { category: 'alpha', count: 2, total: 50, avg: 25 },
      { category: 'zebra', count: 1, total: 50, avg: 50 },
    ])
  })
})

describe('simple-aggregation — pipeline enforcement', () => {
  it('totalsByCategory is one aggregation pipeline (no find())', async () => {
    const rows = await expectSinglePipeline(() => totalsByCategory(coll))
    expect(rows).toEqual([
      { category: 'electronics', count: 2, total: 150, avg: 75 },
      { category: 'books', count: 3, total: 60, avg: 20 },
    ])
  })

  it('monthlyRevenue is one aggregation pipeline (no find())', async () => {
    const rows = await expectSinglePipeline(() => monthlyRevenue(coll))
    expect(rows).toEqual([
      { month: '2026-01', total: 130 },
      { month: '2026-02', total: 80 },
    ])
  })
})
