import { Collection, MongoClient } from 'mongodb'
import type { Db } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { categoryStats, orderFacets, revenueByMonth, topCustomers } from '../src/index.js'
import type { CustomerDoc, OrderDoc } from '../src/index.js'

const CUSTOMERS: CustomerDoc[] = [
  { _id: 'c1', name: 'Ada Lovelace' },
  { _id: 'c2', name: 'Grace Hopper' },
  { _id: 'c3', name: 'Alan Turing' },
  { _id: 'c4', name: 'Barbara Liskov' },
]

const day = (iso: string) => new Date(`${iso}T10:00:00.000Z`)

/**
 * Fixed dataset — 20 orders, 4 customers, 3 categories, 3 months. Totals per order
 * (sum of qty * unitPriceCents) are annotated; every expectation below is derived
 * from these numbers by hand.
 */
const ORDERS: OrderDoc[] = [
  // ---- January 2024: paid revenue 7000+1500+20000+4500 = 33000 (4 paid orders)
  { _id: 'o01', customerId: 'c1', status: 'paid',      placedAt: day('2024-01-05'),
    items: [ { sku: 'bk-alg',  category: 'books',       qty: 2,  unitPriceCents: 1000 },    // 2000
             { sku: 'el-key',  category: 'electronics', qty: 1,  unitPriceCents: 5000 } ] },// 5000 → 7000
  { _id: 'o02', customerId: 'c2', status: 'paid',      placedAt: day('2024-01-08'),
    items: [ { sku: 'bk-cob',  category: 'books',       qty: 1,  unitPriceCents: 1500 } ] },// 1500
  { _id: 'o03', customerId: 'c1', status: 'pending',   placedAt: day('2024-01-10'),
    items: [ { sku: 'ty-bot',  category: 'toys',        qty: 3,  unitPriceCents: 2000 } ] },// 6000 (not revenue)
  { _id: 'o04', customerId: 'c3', status: 'paid',      placedAt: day('2024-01-15'),
    items: [ { sku: 'el-mon',  category: 'electronics', qty: 2,  unitPriceCents: 10000 } ] },// 20000
  { _id: 'o05', customerId: 'c4', status: 'cancelled', placedAt: day('2024-01-20'),
    items: [ { sku: 'bk-alg',  category: 'books',       qty: 5,  unitPriceCents: 1000 } ] },// 5000 (not revenue)
  { _id: 'o06', customerId: 'c2', status: 'paid',      placedAt: day('2024-01-25'),
    items: [ { sku: 'ty-car',  category: 'toys',        qty: 1,  unitPriceCents: 2500 },    // 2500
             { sku: 'bk-alg',  category: 'books',       qty: 2,  unitPriceCents: 1000 } ] },// 2000 → 4500

  // ---- February 2024: paid revenue 3000+15000+10000+3600+4400 = 36000 (5 paid orders)
  { _id: 'o07', customerId: 'c3', status: 'paid',      placedAt: day('2024-02-02'),
    items: [ { sku: 'bk-ent',  category: 'books',       qty: 1,  unitPriceCents: 3000 } ] },// 3000
  { _id: 'o08', customerId: 'c1', status: 'paid',      placedAt: day('2024-02-05'),
    items: [ { sku: 'el-ssd',  category: 'electronics', qty: 1,  unitPriceCents: 15000 } ] },// 15000
  { _id: 'o09', customerId: 'c4', status: 'paid',      placedAt: day('2024-02-10'),
    items: [ { sku: 'ty-dice', category: 'toys',        qty: 4,  unitPriceCents: 500 },     // 2000
             { sku: 'el-hub',  category: 'electronics', qty: 1,  unitPriceCents: 8000 } ] },// 8000 → 10000
  { _id: 'o10', customerId: 'c2', status: 'cancelled', placedAt: day('2024-02-12'),
    items: [ { sku: 'el-tv',   category: 'electronics', qty: 1,  unitPriceCents: 99999 } ] },// 99999 (not revenue)
  { _id: 'o11', customerId: 'c1', status: 'paid',      placedAt: day('2024-02-18'),
    items: [ { sku: 'bk-set',  category: 'books',       qty: 3,  unitPriceCents: 1200 } ] },// 3600
  { _id: 'o12', customerId: 'c3', status: 'pending',   placedAt: day('2024-02-20'),
    items: [ { sku: 'ty-bot',  category: 'toys',        qty: 2,  unitPriceCents: 2500 } ] },// 5000 (not revenue)
  { _id: 'o13', customerId: 'c4', status: 'paid',      placedAt: day('2024-02-25'),
    items: [ { sku: 'bk-rare', category: 'books',       qty: 1,  unitPriceCents: 4400 } ] },// 4400

  // ---- March 2024: paid revenue 6000+25000+5000+13600+900 = 50500 (5 paid orders)
  { _id: 'o14', customerId: 'c1', status: 'paid',      placedAt: day('2024-03-01'),
    items: [ { sku: 'ty-kit',  category: 'toys',        qty: 2,  unitPriceCents: 3000 } ] },// 6000
  { _id: 'o15', customerId: 'c2', status: 'paid',      placedAt: day('2024-03-04'),
    items: [ { sku: 'el-tab',  category: 'electronics', qty: 1,  unitPriceCents: 25000 } ] },// 25000
  { _id: 'o16', customerId: 'c3', status: 'paid',      placedAt: day('2024-03-08'),
    items: [ { sku: 'bk-alg',  category: 'books',       qty: 2,  unitPriceCents: 2000 },    // 4000
             { sku: 'ty-dice', category: 'toys',        qty: 1,  unitPriceCents: 1000 } ] },// 1000 → 5000
  { _id: 'o17', customerId: 'c4', status: 'paid',      placedAt: day('2024-03-12'),
    items: [ { sku: 'el-cam',  category: 'electronics', qty: 2,  unitPriceCents: 6800 } ] },// 13600
  { _id: 'o18', customerId: 'c1', status: 'paid',      placedAt: day('2024-03-15'),
    items: [ { sku: 'bk-zine', category: 'books',       qty: 1,  unitPriceCents: 900 } ] }, // 900
  { _id: 'o19', customerId: 'c2', status: 'pending',   placedAt: day('2024-03-20'),
    items: [ { sku: 'bk-cob',  category: 'books',       qty: 1,  unitPriceCents: 5000 } ] },// 5000 (not revenue)
  { _id: 'o20', customerId: 'c4', status: 'cancelled', placedAt: day('2024-03-25'),
    items: [ { sku: 'ty-dice', category: 'toys',        qty: 10, unitPriceCents: 100 } ] }, // 1000 (not revenue)
]

// Paid spend per customer (used by topCustomers expectations):
//   c1: o01 7000 + o08 15000 + o11 3600 + o14 6000 + o18 900 = 32500 (5 orders)
//   c2: o02 1500 + o06 4500 + o15 25000                      = 31000 (3 orders)
//   c3: o04 20000 + o07 3000 + o16 5000                      = 28000 (3 orders)
//   c4: o09 10000 + o13 4400 + o17 13600                     = 28000 (3 orders)  ← ties c3

let server: MongoMemoryServer
let client: MongoClient
let db: Db
let orders: Collection<OrderDoc>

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
  await db.collection<CustomerDoc>('customers').insertMany(CUSTOMERS)
  orders = db.collection<OrderDoc>('orders')
  await orders.insertMany(ORDERS)
})

afterEach(() => {
  vi.restoreAllMocks()
})

/**
 * Runs `fn` with spies on the driver's Collection prototype and asserts the
 * README constraint: exactly one aggregate() call and no find() — the widget
 * must be a single aggregation pipeline, not documents fetched into Node and
 * reduced with JavaScript.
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

describe('aggregations — normal cases', () => {
  it('revenueByMonth sums paid orders per month, chronologically', async () => {
    await expect(revenueByMonth(orders)).resolves.toStrictEqual([
      { month: '2024-01', revenueCents: 33000, orderCount: 4 },
      { month: '2024-02', revenueCents: 36000, orderCount: 5 },
      { month: '2024-03', revenueCents: 50500, orderCount: 5 },
    ])
  })

  it('topCustomers ranks by paid spend with a deterministic tie-break', async () => {
    // c3 and c4 both total 28000 → customerId ascending puts c3 first.
    await expect(topCustomers(db, 4)).resolves.toStrictEqual([
      { customerId: 'c1', name: 'Ada Lovelace',   totalSpentCents: 32500, orders: 5 },
      { customerId: 'c2', name: 'Grace Hopper',   totalSpentCents: 31000, orders: 3 },
      { customerId: 'c3', name: 'Alan Turing',    totalSpentCents: 28000, orders: 3 },
      { customerId: 'c4', name: 'Barbara Liskov', totalSpentCents: 28000, orders: 3 },
    ])
  })

  it('categoryStats aggregates qty, revenue, and rounded per-order average', async () => {
    await expect(categoryStats(orders)).resolves.toStrictEqual([
      // books: paid orders o01,o02,o06,o07,o11,o13,o16,o18
      //   qty 2+1+2+1+3+1+2+1 = 13; revenue 2000+1500+2000+3000+3600+4400+4000+900 = 21400
      //   avg = 21400 / 8 orders = 2675
      { category: 'books', totalQty: 13, revenueCents: 21400, avgOrderValueCents: 2675 },
      // electronics: paid orders o01,o04,o08,o09,o15,o17
      //   qty 1+2+1+1+1+2 = 8; revenue 5000+20000+15000+8000+25000+13600 = 86600
      //   avg = 86600 / 6 = 14433.33… → rounds to 14433
      { category: 'electronics', totalQty: 8, revenueCents: 86600, avgOrderValueCents: 14433 },
      // toys: paid orders o06,o09,o14,o16
      //   qty 1+4+2+1 = 8; revenue 2500+2000+6000+1000 = 11500; avg = 11500 / 4 = 2875
      { category: 'toys', totalQty: 8, revenueCents: 11500, avgOrderValueCents: 2875 },
    ])
  })

  it('orderFacets counts every status', async () => {
    const facets = await orderFacets(orders)
    expect(facets.byStatus).toStrictEqual([
      { _id: 'cancelled', count: 3 }, // o05, o10, o20
      { _id: 'paid', count: 14 },
      { _id: 'pending', count: 3 },   // o03, o12, o19
    ])
  })

  it('orderFacets buckets order totals over all statuses', async () => {
    const facets = await orderFacets(orders)
    expect(facets.priceBuckets).toStrictEqual([
      // <5000: o02 1500, o06 4500, o07 3000, o11 3600, o13 4400, o18 900, o20 1000
      { _id: 0, count: 7 },
      // 5000–19999: o01 7000, o03 6000, o05 5000, o08 15000, o09 10000,
      //             o12 5000, o14 6000, o16 5000, o17 13600, o19 5000
      { _id: 5000, count: 10 },
      // 20000–99999: o04 20000, o10 99999, o15 25000
      { _id: 20000, count: 3 },
      // nothing reaches 'huge' (>= 100000) — the default bucket must be absent
    ])
  })

  it('orderFacets returns the 5 newest orders with computed totals', async () => {
    const facets = await orderFacets(orders)
    expect(facets.recentOrders).toStrictEqual([
      { _id: 'o20', placedAt: day('2024-03-25'), totalCents: 1000 },
      { _id: 'o19', placedAt: day('2024-03-20'), totalCents: 5000 },
      { _id: 'o18', placedAt: day('2024-03-15'), totalCents: 900 },
      { _id: 'o17', placedAt: day('2024-03-12'), totalCents: 13600 },
      { _id: 'o16', placedAt: day('2024-03-08'), totalCents: 5000 },
    ])
  })
})

describe('aggregations — edge cases', () => {
  it('a month whose paid orders vanish disappears from revenueByMonth', async () => {
    await orders.deleteMany({ status: 'paid', placedAt: { $gte: new Date('2024-03-01') } })
    await expect(revenueByMonth(orders)).resolves.toStrictEqual([
      { month: '2024-01', revenueCents: 33000, orderCount: 4 },
      { month: '2024-02', revenueCents: 36000, orderCount: 5 },
    ])
  })

  it('no paid orders at all → empty revenue and top-customer reports', async () => {
    await orders.updateMany({}, { $set: { status: 'cancelled' } })
    await expect(revenueByMonth(orders)).resolves.toStrictEqual([])
    await expect(topCustomers(db, 3)).resolves.toStrictEqual([])
    await expect(categoryStats(orders)).resolves.toStrictEqual([])
  })

  it('topCustomers truncates after sorting when limit < customer count', async () => {
    await expect(topCustomers(db, 2)).resolves.toStrictEqual([
      { customerId: 'c1', name: 'Ada Lovelace', totalSpentCents: 32500, orders: 5 },
      { customerId: 'c2', name: 'Grace Hopper', totalSpentCents: 31000, orders: 3 },
    ])
  })

  it('a limit beyond the customer count returns everyone, still sorted', async () => {
    const result = await topCustomers(db, 50)
    expect(result).toHaveLength(4)
    expect(result.map((c) => c.customerId)).toEqual(['c1', 'c2', 'c3', 'c4'])
  })

  it('an order past the last boundary lands in the huge bucket', async () => {
    await orders.insertOne({
      _id: 'o21',
      customerId: 'c1',
      status: 'paid',
      placedAt: day('2024-03-30'),
      items: [{ sku: 'el-rack', category: 'electronics', qty: 3, unitPriceCents: 50000 }], // 150000
    })
    const facets = await orderFacets(orders)
    expect(facets.priceBuckets).toStrictEqual([
      { _id: 0, count: 7 },
      { _id: 5000, count: 10 },
      { _id: 20000, count: 3 },
      { _id: 'huge', count: 1 },
    ])
  })
})

describe('aggregations — pipeline enforcement', () => {
  it('revenueByMonth is one aggregation pipeline (no find())', async () => {
    const rows = await expectSinglePipeline(() => revenueByMonth(orders))
    expect(rows).toStrictEqual([
      { month: '2024-01', revenueCents: 33000, orderCount: 4 },
      { month: '2024-02', revenueCents: 36000, orderCount: 5 },
      { month: '2024-03', revenueCents: 50500, orderCount: 5 },
    ])
  })

  it('topCustomers is one aggregation pipeline — the join stays inside it (no find())', async () => {
    const rows = await expectSinglePipeline(() => topCustomers(db, 2))
    expect(rows).toStrictEqual([
      { customerId: 'c1', name: 'Ada Lovelace', totalSpentCents: 32500, orders: 5 },
      { customerId: 'c2', name: 'Grace Hopper', totalSpentCents: 31000, orders: 3 },
    ])
  })

  it('categoryStats is one aggregation pipeline (no find())', async () => {
    const rows = await expectSinglePipeline(() => categoryStats(orders))
    expect(rows.map((r) => r.category)).toStrictEqual(['books', 'electronics', 'toys'])
  })

  it('orderFacets is one aggregation pipeline with a single $facet (no find())', async () => {
    const facets = await expectSinglePipeline(() => orderFacets(orders))
    expect(facets.byStatus).toStrictEqual([
      { _id: 'cancelled', count: 3 },
      { _id: 'paid', count: 14 },
      { _id: 'pending', count: 3 },
    ])
  })
})
