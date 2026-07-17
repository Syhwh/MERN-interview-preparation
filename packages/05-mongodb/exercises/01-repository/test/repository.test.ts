import { MongoClient } from 'mongodb'
import type { Db } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createUserRepo, DuplicateEmailError } from '../src/index.js'
import type { CreateUserInput, User, UserRepo } from '../src/index.js'

const ADA: CreateUserInput = {
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  age: 36,
  tags: ['math', 'pioneer'],
  bio: 'Wrote the first published algorithm for a machine that was never built.',
}
const GRACE: CreateUserInput = {
  email: 'grace@example.com',
  name: 'Grace Hopper',
  age: 45,
  tags: ['navy', 'compilers'],
  bio: 'Coined "debugging" after taping an actual moth into a logbook.',
}
const ALAN: CreateUserInput = {
  email: 'alan@example.com',
  name: 'Alan Turing',
  age: 41,
  tags: ['math', 'crypto'],
  bio: 'Formalized computation itself, then helped shorten a world war.',
}
const BARBARA: CreateUserInput = {
  email: 'barbara@example.com',
  name: 'Barbara Liskov',
  age: 28,
  tags: ['software'],
  bio: 'Substitution principle, CLU, and half of modern abstraction thinking.',
}

let server: MongoMemoryServer
let client: MongoClient
let db: Db
let repo: UserRepo
let seeded: { ada: User; grace: User; alan: User; barbara: User }

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  db = client.db('repo-exercise')
})

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await db.dropDatabase()
  repo = createUserRepo(db)
  await repo.ensureIndexes()
  // Insertion order matters: 'newest' sort must return the reverse of this.
  seeded = {
    ada: await repo.create(ADA),
    grace: await repo.create(GRACE),
    alan: await repo.create(ALAN),
    barbara: await repo.create(BARBARA),
  }
})

describe('createUserRepo — normal cases', () => {
  it('create returns the stored user with a string id and a repo-set createdAt', async () => {
    const eve = await repo.create({
      email: 'eve@example.com',
      name: 'Eve Test',
      age: 30,
      tags: [],
      bio: 'Placeholder person.',
    })
    expect(eve.id).toMatch(/^[0-9a-f]{24}$/)
    expect(eve.createdAt).toBeInstanceOf(Date)
    expect(eve).not.toHaveProperty('_id')
    expect(eve.email).toBe('eve@example.com')
    expect(eve.tags).toEqual([])

    // Round-trip: findById returns exactly what create returned.
    await expect(repo.findById(eve.id)).resolves.toStrictEqual(eve)
  })

  it('findById returns the user, or null for a valid-but-absent id', async () => {
    await expect(repo.findById(seeded.ada.id)).resolves.toStrictEqual(seeded.ada)
    await expect(repo.findById('ffffffffffffffffffffffff')).resolves.toBeNull()
  })

  it('findByEmail matches case-insensitively', async () => {
    await expect(repo.findByEmail('grace@example.com')).resolves.toStrictEqual(seeded.grace)
    await expect(repo.findByEmail('GRACE@EXAMPLE.COM')).resolves.toStrictEqual(seeded.grace)
    await expect(repo.findByEmail('nobody@example.com')).resolves.toBeNull()
  })

  it('list defaults to newest-first with a stable order', async () => {
    const result = await repo.list()
    expect(result.map((u) => u.email)).toEqual([
      'barbara@example.com',
      'alan@example.com',
      'grace@example.com',
      'ada@example.com',
    ])
  })

  it('list filters by tag and by minAge (combinable)', async () => {
    const math = await repo.list({ filter: { tag: 'math' } })
    expect(math.map((u) => u.email)).toEqual(['alan@example.com', 'ada@example.com'])

    const over40 = await repo.list({ filter: { minAge: 40 } })
    expect(over40.map((u) => u.email)).toEqual(['alan@example.com', 'grace@example.com'])

    const both = await repo.list({ filter: { tag: 'math', minAge: 40 } })
    expect(both.map((u) => u.email)).toEqual(['alan@example.com'])
  })

  it('list sorts by name and paginates with limit/skip', async () => {
    // Name asc: Ada, Alan, Barbara, Grace → skip 1, limit 2 → Alan, Barbara.
    const page = await repo.list({ sort: 'name', skip: 1, limit: 2 })
    expect(page.map((u) => u.name)).toEqual(['Alan Turing', 'Barbara Liskov'])
  })

  it('update $sets only the provided fields and returns the updated doc', async () => {
    const updated = await repo.update(seeded.ada.id, { age: 37, tags: ['math'] })
    expect(updated).toStrictEqual({
      ...seeded.ada,
      age: 37,
      tags: ['math'],
    })
    // Untouched fields survived (spot-check through a fresh read).
    const fresh = await repo.findById(seeded.ada.id)
    expect(fresh?.bio).toBe(ADA.bio)
    expect(fresh?.createdAt).toStrictEqual(seeded.ada.createdAt)
  })

  it('remove deletes the user and reports whether anything was removed', async () => {
    await expect(repo.remove(seeded.barbara.id)).resolves.toBe(true)
    await expect(repo.findById(seeded.barbara.id)).resolves.toBeNull()
    await expect(repo.remove(seeded.barbara.id)).resolves.toBe(false)
  })

  it('bulkUpsertByEmail mixes inserts and updates in one call and reports counts', async () => {
    const result = await repo.bulkUpsertByEmail([
      { ...GRACE, age: 46 }, // existing → modified
      { email: 'eve@example.com', name: 'Eve Test', age: 30, tags: [], bio: 'New.' },
      { email: 'frank@example.com', name: 'Frank Test', age: 51, tags: ['ops'], bio: 'New.' },
    ])
    expect(result).toEqual({ upserted: 2, modified: 1 })

    await expect(db.collection('users').countDocuments()).resolves.toBe(6)
    const grace = await repo.findByEmail('grace@example.com')
    expect(grace?.age).toBe(46)
    // An update must not reset the original createdAt.
    expect(grace?.createdAt).toStrictEqual(seeded.grace.createdAt)
    const frank = await repo.findByEmail('frank@example.com')
    expect(frank?.name).toBe('Frank Test')
    expect(frank?.createdAt).toBeInstanceOf(Date)
  })
})

describe('createUserRepo — edge cases', () => {
  it('invalid ObjectId strings are misses, never throws', async () => {
    await expect(repo.findById('not-an-id')).resolves.toBeNull()
    // 24 chars, but not hex — still invalid.
    await expect(repo.findById('zzzzzzzzzzzzzzzzzzzzzzzz')).resolves.toBeNull()
    await expect(repo.update('not-an-id', { age: 1 })).resolves.toBeNull()
    await expect(repo.remove('not-an-id')).resolves.toBe(false)
  })

  it('list never returns bio or _id', async () => {
    const result = await repo.list()
    expect(result).toHaveLength(4)
    for (const user of result) {
      expect(user).not.toHaveProperty('bio')
      expect(user).not.toHaveProperty('_id')
      expect(typeof user.id).toBe('string')
      expect(user.createdAt).toBeInstanceOf(Date)
    }
  })

  it('create with a duplicate email throws DuplicateEmailError — same or different casing', async () => {
    await expect(repo.create({ ...ADA })).rejects.toBeInstanceOf(DuplicateEmailError)

    const err = await repo.create({ ...ADA, email: 'Ada@EXAMPLE.com' }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(DuplicateEmailError)
    expect((err as DuplicateEmailError).email).toBe('Ada@EXAMPLE.com')
    expect((err as DuplicateEmailError).cause).toBeDefined()

    // Nothing was inserted by the failed attempts.
    await expect(db.collection('users').countDocuments()).resolves.toBe(4)
  })

  it('update that would steal another user’s email throws DuplicateEmailError', async () => {
    await expect(
      repo.update(seeded.alan.id, { email: 'GRACE@example.com' }),
    ).rejects.toBeInstanceOf(DuplicateEmailError)
    // Alan is unchanged.
    const alan = await repo.findById(seeded.alan.id)
    expect(alan?.email).toBe('alan@example.com')
  })

  it('update with an empty patch returns the document unchanged', async () => {
    await expect(repo.update(seeded.ada.id, {})).resolves.toStrictEqual(seeded.ada)
  })

  it('update of a missing (but valid) id returns null', async () => {
    await expect(repo.update('ffffffffffffffffffffffff', { age: 99 })).resolves.toBeNull()
  })

  it('bulkUpsertByEmail matches case-insensitively and tolerates an empty batch', async () => {
    const result = await repo.bulkUpsertByEmail([
      { ...GRACE, email: 'GRACE@example.com', age: 50 },
    ])
    expect(result).toEqual({ upserted: 0, modified: 1 })
    await expect(db.collection('users').countDocuments()).resolves.toBe(4)
    const grace = await repo.findByEmail('grace@example.com')
    expect(grace?.age).toBe(50)

    await expect(repo.bulkUpsertByEmail([])).resolves.toEqual({ upserted: 0, modified: 0 })
  })
})
