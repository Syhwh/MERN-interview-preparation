import { MongoClient } from 'mongodb'
import type { Db } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  deleteItem,
  findAllItems,
  findItemById,
  insertItem,
  updateItem,
} from '../src/index.js'
import type { Item, ItemInput } from '../src/index.js'

const WIDGET: ItemInput = { name: 'Widget', price: 9.99, tags: ['hardware', 'small'] }
const GADGET: ItemInput = { name: 'Gadget', price: 19.5, tags: ['electronics'] }

let server: MongoMemoryServer
let client: MongoClient
let db: Db

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  db = client.db('crud-exercise')
})

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await db.dropDatabase()
})

describe('basic-crud — normal cases', () => {
  it('insertItem stores the item with a string id and a repo-set createdAt', async () => {
    const item = await insertItem(db, WIDGET)
    expect(item.id).toMatch(/^[0-9a-f]{24}$/)
    expect(item.createdAt).toBeInstanceOf(Date)
    expect(item).not.toHaveProperty('_id')
    expect(item.name).toBe('Widget')
    expect(item.price).toBe(9.99)
    expect(item.tags).toEqual(['hardware', 'small'])
  })

  it('findItemById round-trips exactly what insertItem returned', async () => {
    const item = await insertItem(db, WIDGET)
    await expect(findItemById(db, item.id)).resolves.toStrictEqual(item)
  })

  it('findAllItems returns every inserted item', async () => {
    await insertItem(db, WIDGET)
    await insertItem(db, GADGET)
    const all = await findAllItems(db)
    expect(all).toHaveLength(2)
    expect(all.map((i) => i.name).sort()).toEqual(['Gadget', 'Widget'])
    for (const item of all) {
      expect(item).not.toHaveProperty('_id')
      expect(typeof item.id).toBe('string')
    }
  })

  it('updateItem $sets only the provided fields and returns the updated doc', async () => {
    const item = await insertItem(db, WIDGET)
    const updated = await updateItem(db, item.id, { price: 12.5, tags: ['hardware'] })
    expect(updated).toStrictEqual({ ...item, price: 12.5, tags: ['hardware'] })
    // Untouched fields (name, createdAt) survived.
    const fresh = await findItemById(db, item.id)
    expect(fresh?.name).toBe('Widget')
    expect(fresh?.createdAt).toStrictEqual(item.createdAt)
  })

  it('deleteItem removes the document and reports success', async () => {
    const item = await insertItem(db, WIDGET)
    await expect(deleteItem(db, item.id)).resolves.toBe(true)
    await expect(findItemById(db, item.id)).resolves.toBeNull()
  })
})

describe('basic-crud — edge cases', () => {
  it('findItemById with an invalid ObjectId string returns null, never throws', async () => {
    await expect(findItemById(db, 'not-an-id')).resolves.toBeNull()
    // 24 chars, but not hex — still invalid.
    await expect(findItemById(db, 'zzzzzzzzzzzzzzzzzzzzzzzz')).resolves.toBeNull()
  })

  it('findItemById with a valid-but-absent id returns null', async () => {
    await expect(findItemById(db, 'ffffffffffffffffffffffff')).resolves.toBeNull()
  })

  it('findAllItems on an empty collection returns []', async () => {
    await expect(findAllItems(db)).resolves.toEqual([])
  })

  it('updateItem returns null for a missing id and for an invalid id', async () => {
    await expect(updateItem(db, 'ffffffffffffffffffffffff', { price: 1 })).resolves.toBeNull()
    await expect(updateItem(db, 'not-an-id', { price: 1 })).resolves.toBeNull()
  })

  it('updateItem with an empty patch returns the document unchanged', async () => {
    const item = await insertItem(db, WIDGET)
    await expect(updateItem(db, item.id, {})).resolves.toStrictEqual(item)
  })

  it('deleteItem twice reports true then false, and false for an invalid id', async () => {
    const item = await insertItem(db, WIDGET)
    await expect(deleteItem(db, item.id)).resolves.toBe(true)
    await expect(deleteItem(db, item.id)).resolves.toBe(false)
    await expect(deleteItem(db, 'not-an-id')).resolves.toBe(false)
  })
})
