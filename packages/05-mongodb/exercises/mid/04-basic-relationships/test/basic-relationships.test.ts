import { MongoClient } from 'mongodb'
import type { Db } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { joinManually, ordersWithCustomer } from '../src/index.js'
import type { Customer, Order } from '../src/index.js'

// Fixed seed.
//  customers: 1 Alice, 2 Bob, 3 Carol (Carol has no orders)
//  orders:
//    1 → customer 1 (Alice), amount 100
//    2 → customer 2 (Bob),   amount 50
//    3 → customer 1 (Alice), amount 25
//    4 → customer 99 (MISSING), amount 999  ← orphan, must be dropped by both functions
const CUSTOMERS: Customer[] = [
  { _id: 1, name: 'Alice' },
  { _id: 2, name: 'Bob' },
  { _id: 3, name: 'Carol' },
]
const ORDERS: Order[] = [
  { _id: 1, customerId: 1, amount: 100 },
  { _id: 2, customerId: 2, amount: 50 },
  { _id: 3, customerId: 1, amount: 25 },
  { _id: 4, customerId: 99, amount: 999 },
]

const EXPECTED = [
  { orderId: 1, amount: 100, customerName: 'Alice' },
  { orderId: 2, amount: 50, customerName: 'Bob' },
  { orderId: 3, amount: 25, customerName: 'Alice' },
]

let server: MongoMemoryServer
let client: MongoClient
let db: Db

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  db = client.db('rel-exercise')
})

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await db.dropDatabase()
  await db.collection<Customer>('customers').insertMany(CUSTOMERS.map((c) => ({ ...c })))
  await db.collection<Order>('orders').insertMany(ORDERS.map((o) => ({ ...o })))
})

describe('basic-relationships — normal cases', () => {
  it('ordersWithCustomer joins each order to its customer name via $lookup', async () => {
    await expect(ordersWithCustomer(db)).resolves.toEqual(EXPECTED)
  })

  it('joinManually produces the same joined rows', async () => {
    await expect(joinManually(db)).resolves.toEqual(EXPECTED)
  })

  it('both functions agree on the exact result', async () => {
    const viaLookup = await ordersWithCustomer(db)
    const viaManual = await joinManually(db)
    expect(viaLookup).toEqual(viaManual)
  })
})

describe('basic-relationships — edge cases', () => {
  it('an order with a missing customer is dropped (inner-join semantics)', async () => {
    const rows = await ordersWithCustomer(db)
    expect(rows.map((r) => r.orderId)).not.toContain(4)
    expect(rows).toHaveLength(3)
  })

  it('joinManually also drops the orphan order', async () => {
    const rows = await joinManually(db)
    expect(rows.map((r) => r.orderId)).not.toContain(4)
    expect(rows).toHaveLength(3)
  })

  it('a customer with no orders contributes no rows', async () => {
    const rows = await ordersWithCustomer(db)
    // Carol (id 3) has no orders → her name never appears.
    expect(rows.map((r) => r.customerName)).not.toContain('Carol')
  })

  it('both functions return [] when there are no orders', async () => {
    await db.collection<Order>('orders').deleteMany({})
    await expect(ordersWithCustomer(db)).resolves.toEqual([])
    await expect(joinManually(db)).resolves.toEqual([])
  })
})
