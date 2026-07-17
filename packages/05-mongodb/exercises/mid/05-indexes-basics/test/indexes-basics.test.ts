import { MongoClient, MongoServerError } from 'mongodb'
import type { Collection, Db } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  ensureEmailIndex,
  explainEmailQuery,
  findByEmail,
  planUsesIndex,
} from '../src/index.js'
import type { User } from '../src/index.js'

const SEED: User[] = [
  { email: 'alice@example.com', name: 'Alice' },
  { email: 'bob@example.com', name: 'Bob' },
  { email: 'carol@example.com', name: 'Carol' },
]

let server: MongoMemoryServer
let client: MongoClient
let db: Db
let coll: Collection<User>

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  db = client.db('index-exercise')
})

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await db.dropDatabase()
  coll = db.collection<User>('users')
  await coll.insertMany(SEED.map((u) => ({ ...u })))
  await ensureEmailIndex(coll)
})

describe('indexes-basics — normal cases', () => {
  it('ensureEmailIndex creates a unique index on email', async () => {
    const indexes = await coll.indexes()
    const emailIndex = indexes.find((i) => i.key?.email === 1)
    expect(emailIndex).toBeDefined()
    expect(emailIndex?.unique).toBe(true)
  })

  it('ensureEmailIndex is idempotent', async () => {
    await expect(ensureEmailIndex(coll)).resolves.toBeDefined()
    await expect(ensureEmailIndex(coll)).resolves.toBeDefined()
    // No duplicate index was created — still exactly _id + the email index.
    const indexes = await coll.indexes()
    expect(indexes.filter((i) => i.key?.email === 1)).toHaveLength(1)
  })

  it('findByEmail returns the matching user', async () => {
    const bob = await findByEmail(coll, 'bob@example.com')
    expect(bob?.name).toBe('Bob')
  })

  it('findByEmail returns null when no user matches', async () => {
    await expect(findByEmail(coll, 'nobody@example.com')).resolves.toBeNull()
  })

  it('the email lookup uses the index (IXSCAN, not COLLSCAN)', async () => {
    const explain = await explainEmailQuery(coll, 'bob@example.com')
    expect(planUsesIndex(explain)).toBe(true)
  })
})

describe('indexes-basics — edge cases', () => {
  it('inserting a duplicate email is rejected with code 11000', async () => {
    const err = await coll
      .insertOne({ email: 'alice@example.com', name: 'Alice Two' })
      .catch((e: unknown) => e)
    expect(err).toBeInstanceOf(MongoServerError)
    expect((err as MongoServerError).code).toBe(11000)
    // The duplicate was not stored.
    await expect(coll.countDocuments({ email: 'alice@example.com' })).resolves.toBe(1)
  })

  it('a query on a non-indexed field falls back to a collection scan (control)', async () => {
    // `name` has no index → the planner can only scan the whole collection.
    const explain = await coll.find({ name: 'Carol' }).explain('executionStats')
    expect(planUsesIndex(explain)).toBe(false)
  })

  it('planUsesIndex distinguishes the indexed lookup from the collection scan', async () => {
    const indexed = await explainEmailQuery(coll, 'alice@example.com')
    const scanned = await coll.find({ name: 'Alice' }).explain('executionStats')
    expect(planUsesIndex(indexed)).toBe(true)
    expect(planUsesIndex(scanned)).toBe(false)
  })
})
