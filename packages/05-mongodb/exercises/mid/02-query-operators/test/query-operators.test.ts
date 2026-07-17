import { MongoClient } from 'mongodb'
import type { Collection, Db } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  findByTags,
  findInPriceRange,
  findOnSaleOrPremium,
  queryProducts,
  searchByName,
} from '../src/index.js'
import type { Product } from '../src/index.js'

// Fixed, deterministic seed. _id is a plain number so expected results read clearly.
//  id | name              | price | tags                    | onSale | premium
//  ---+-------------------+-------+-------------------------+--------+--------
//   1 | Widget            |    10 | hardware, small         | true   | false
//   2 | Gadget            |    25 | electronics             | false  | true
//   3 | Gizmo             |    50 | electronics, premium    | false  | false
//   4 | Doohickey         |     5 | small                   | true   | false
//   5 | Contraption       |   100 | hardware                | false  | true
//   6 | Widget Pro (2.0)  |    30 | hardware, premium       | true   | true
//   7 | Model 2A0         |    40 | electronics             | false  | false
const SEED: Product[] = [
  { _id: 1, name: 'Widget', price: 10, tags: ['hardware', 'small'], onSale: true, premium: false },
  { _id: 2, name: 'Gadget', price: 25, tags: ['electronics'], onSale: false, premium: true },
  { _id: 3, name: 'Gizmo', price: 50, tags: ['electronics', 'premium'], onSale: false, premium: false },
  { _id: 4, name: 'Doohickey', price: 5, tags: ['small'], onSale: true, premium: false },
  { _id: 5, name: 'Contraption', price: 100, tags: ['hardware'], onSale: false, premium: true },
  { _id: 6, name: 'Widget Pro (2.0)', price: 30, tags: ['hardware', 'premium'], onSale: true, premium: true },
  { _id: 7, name: 'Model 2A0', price: 40, tags: ['electronics'], onSale: false, premium: false },
]

let server: MongoMemoryServer
let client: MongoClient
let db: Db
let coll: Collection<Product>

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  db = client.db('query-exercise')
})

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await db.dropDatabase()
  coll = db.collection<Product>('products')
  await coll.insertMany(SEED.map((p) => ({ ...p, tags: [...p.tags] })))
})

const ids = (rows: Product[]): number[] => rows.map((r) => r._id)

describe('query-operators — normal cases', () => {
  it('findInPriceRange returns products with price in [min, max] inclusive', async () => {
    // 15..60 → Gadget(25), Gizmo(50), Widget Pro(30), Model 2A0(40) → ids 2, 3, 6, 7
    expect(ids(await findInPriceRange(coll, 15, 60))).toEqual([2, 3, 6, 7])
  })

  it('findInPriceRange includes the exact boundaries', async () => {
    // 5..10 → Doohickey(5), Widget(10) → ids 1, 4
    expect(ids(await findInPriceRange(coll, 5, 10))).toEqual([1, 4])
  })

  it('findByTags matches any product carrying at least one tag ($in)', async () => {
    // electronics → Gadget, Gizmo, Model 2A0 → ids 2, 3, 7
    expect(ids(await findByTags(coll, ['electronics']))).toEqual([2, 3, 7])
    // hardware OR premium → ids 1, 3, 5, 6
    expect(ids(await findByTags(coll, ['hardware', 'premium']))).toEqual([1, 3, 5, 6])
  })

  it('searchByName matches case-insensitively', async () => {
    // 'widget' → Widget(1), Widget Pro (2.0)(6)
    expect(ids(await searchByName(coll, 'widget'))).toEqual([1, 6])
    expect(ids(await searchByName(coll, 'WIDGET'))).toEqual([1, 6])
  })

  it('findOnSaleOrPremium returns products that are onSale OR premium ($or)', async () => {
    // onSale: 1,4,6 ; premium: 2,5,6 ; union sorted → 1, 2, 4, 5, 6
    expect(ids(await findOnSaleOrPremium(coll))).toEqual([1, 2, 4, 5, 6])
  })

  it('queryProducts sorts descending and limits', async () => {
    // price desc: 100(5), 50(3), 40(7), 30(6), 25(2), 10(1), 5(4); limit 3 → 5, 3, 7
    const rows = await queryProducts(coll, { sort: { field: 'price', direction: -1 }, limit: 3 })
    expect(ids(rows)).toEqual([5, 3, 7])
  })

  it('queryProducts sorts ascending and paginates with skip + limit', async () => {
    // price asc: 5(4),10(1),25(2),30(6),40(7),50(3),100(5); skip 2, limit 2 → 2, 6
    const rows = await queryProducts(coll, {
      sort: { field: 'price', direction: 1 },
      skip: 2,
      limit: 2,
    })
    expect(ids(rows)).toEqual([2, 6])
  })
})

describe('query-operators — edge cases', () => {
  it('findInPriceRange with no matches returns []', async () => {
    expect(await findInPriceRange(coll, 200, 300)).toEqual([])
  })

  it('findByTags with an empty tag list matches nothing', async () => {
    expect(await findByTags(coll, [])).toEqual([])
  })

  it('searchByName with no matches returns []', async () => {
    expect(await searchByName(coll, 'nonexistent')).toEqual([])
  })

  it('searchByName treats regex metacharacters as literals', async () => {
    // '2.0' as a raw regex ('.' = any char) would also match 'Model 2A0' (id 7).
    // Escaped, it matches only the literal '2.0' in 'Widget Pro (2.0)' → id 6 alone.
    expect(ids(await searchByName(coll, '2.0'))).toEqual([6])
  })

  it('searchByName with an otherwise-invalid regex fragment does not throw', async () => {
    // A lone '[' is an invalid regex (unterminated class); no name contains it, so
    // escaping it to a literal yields no matches instead of a crash.
    await expect(searchByName(coll, '[')).resolves.toEqual([])
  })

  it('queryProducts with no options returns every product', async () => {
    const rows = await queryProducts(coll)
    expect(rows).toHaveLength(7)
    expect(ids(rows).slice().sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })
})
