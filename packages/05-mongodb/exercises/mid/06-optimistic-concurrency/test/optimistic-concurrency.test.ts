import { MongoClient } from 'mongodb'
import type { Collection } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  ConflictError,
  NotFoundError,
  reserveStock,
  updateIfVersion,
  withRetry,
} from '../src/index.js'
import type { ProductDoc } from '../src/index.js'

const WIDGET: ProductDoc = { _id: 'widget', name: 'Widget', price: 100, stock: 10, version: 0 }

let server: MongoMemoryServer
let client: MongoClient
let col: Collection<ProductDoc>

beforeAll(async () => {
  server = await MongoMemoryServer.create()
  client = new MongoClient(server.getUri())
  await client.connect()
  col = client.db('occ-exercise').collection<ProductDoc>('products')
})

afterAll(async () => {
  await client.close()
  await server.stop()
})

beforeEach(async () => {
  await col.deleteMany({})
  await col.insertOne({ ...WIDGET })
})

/** Simulates a rival writer: bumps the stored version out-of-band. */
async function rivalBump(id: string): Promise<void> {
  await col.updateOne({ _id: id }, { $inc: { version: 1 } })
}

describe('updateIfVersion — guarded single write', () => {
  it('applies the patch and increments version when the expected version matches', async () => {
    const outcome = await updateIfVersion(col, 'widget', { price: 120 }, 0)
    expect(outcome).toEqual({ ok: true, newVersion: 1 })
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc).toEqual({ ...WIDGET, price: 120, version: 1 })
  })

  it('chains: each successful write yields the version the next write must present', async () => {
    const first = await updateIfVersion(col, 'widget', { price: 110 }, 0)
    expect(first).toEqual({ ok: true, newVersion: 1 })
    const second = await updateIfVersion(col, 'widget', { stock: 9 }, 1)
    expect(second).toEqual({ ok: true, newVersion: 2 })
    // Replaying the first write (stale version 0) must now lose.
    await expect(updateIfVersion(col, 'widget', { price: 999 }, 0)).resolves.toEqual({
      ok: false,
      reason: 'version-conflict',
    })
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc).toEqual({ ...WIDGET, price: 110, stock: 9, version: 2 })
  })

  it('a stale version is a version-conflict and writes nothing', async () => {
    await rivalBump('widget') // stored version is now 1
    const outcome = await updateIfVersion(col, 'widget', { price: 999 }, 0)
    expect(outcome).toEqual({ ok: false, reason: 'version-conflict' })
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc?.price).toBe(100)
    expect(doc?.version).toBe(1)
  })

  it('a missing document is not-found, distinct from a conflict', async () => {
    await expect(updateIfVersion(col, 'ghost', { price: 1 }, 0)).resolves.toEqual({
      ok: false,
      reason: 'not-found',
    })
  })

  it('an empty patch is a legal guarded write: it consumes the version', async () => {
    await expect(updateIfVersion(col, 'widget', {}, 0)).resolves.toEqual({
      ok: true,
      newVersion: 1,
    })
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc).toEqual({ ...WIDGET, version: 1 })
  })

  it('rejects a patch carrying repo-owned fields with a TypeError, before any write', async () => {
    const smuggled = { price: 1, version: 42 } as never
    await expect(updateIfVersion(col, 'widget', smuggled, 0)).rejects.toThrow(TypeError)
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc).toEqual(WIDGET)
  })
})

describe('withRetry — read-mutate-guarded-write loop', () => {
  it('succeeds on the first attempt when nobody interferes', async () => {
    const result = await withRetry(col, 'widget', (doc) => ({ price: doc.price + 5 }))
    expect(result.attempts).toBe(1)
    expect(result.doc).toEqual({ ...WIDGET, price: 105, version: 1 })
    await expect(col.findOne({ _id: 'widget' })).resolves.toEqual(result.doc)
  })

  it('retries on a conflict and recomputes the patch from the FRESH document', async () => {
    let calls = 0
    const result = await withRetry(col, 'widget', async (doc) => {
      calls += 1
      // First attempt: a rival lands a write after our read — our guard must miss.
      if (calls === 1) await col.updateOne({ _id: 'widget' }, { $inc: { version: 1, price: 50 } })
      return { price: doc.price + 1 }
    })
    expect(result.attempts).toBe(2)
    // The rival's +50 survived because attempt 2 re-read and re-mutated: 100+50+1.
    expect(result.doc.price).toBe(151)
    expect(result.doc.version).toBe(2)
    await expect(col.findOne({ _id: 'widget' })).resolves.toEqual(result.doc)
  })

  it('throws a typed ConflictError after maxAttempts of persistent contention', async () => {
    const err = await withRetry(
      col,
      'widget',
      async (doc) => {
        await rivalBump('widget') // every attempt loses
        return { price: doc.price + 1 }
      },
      { maxAttempts: 3 },
    ).then(
      () => {
        throw new Error('expected withRetry to reject')
      },
      (e: unknown) => e,
    )
    expect(err).toBeInstanceOf(ConflictError)
    const conflict = err as ConflictError
    expect(conflict.name).toBe('ConflictError')
    expect(conflict.id).toBe('widget')
    expect(conflict.attempts).toBe(3)
    // None of the failed attempts leaked a partial write.
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc?.price).toBe(100)
  })

  it('throws a typed NotFoundError for a missing document', async () => {
    await expect(withRetry(col, 'ghost', (doc) => ({ price: doc.price }))).rejects.toBeInstanceOf(
      NotFoundError,
    )
  })

  it('rejects a non-positive or non-integer maxAttempts with a RangeError', async () => {
    const inc = (doc: Readonly<ProductDoc>) => ({ price: doc.price + 1 })
    await expect(withRetry(col, 'widget', inc, { maxAttempts: 0 })).rejects.toThrow(RangeError)
    await expect(withRetry(col, 'widget', inc, { maxAttempts: 2.5 })).rejects.toThrow(RangeError)
    // Validation happens before any I/O — the doc is untouched.
    await expect(col.findOne({ _id: 'widget' })).resolves.toEqual(WIDGET)
  })

  it('RACE: N concurrent increments all land — no lost updates, version counts the writes', async () => {
    const N = 8
    const results = await Promise.all(
      Array.from({ length: N }, () =>
        withRetry(col, 'widget', (doc) => ({ price: doc.price + 1 }), { maxAttempts: 50 }),
      ),
    )
    const doc = await col.findOne({ _id: 'widget' })
    // The invariant a naive read-modify-write loses: every increment is present.
    expect(doc?.price).toBe(100 + N)
    // Version increments === successful guarded writes.
    expect(doc?.version).toBe(N)
    // Every caller saw a distinct post-write version — a total order of the writes.
    const versions = results.map((r) => r.doc.version).sort((a, b) => a - b)
    expect(versions).toEqual(Array.from({ length: N }, (_, i) => i + 1))
  })
})

describe('reserveStock — predicate-in-the-filter guard', () => {
  it('decrements stock atomically and reports success', async () => {
    await expect(reserveStock(col, 'widget', 4)).resolves.toBe(true)
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc?.stock).toBe(6)
    expect(doc?.version).toBe(0) // reserveStock does not touch the version field
  })

  it('can drain stock to exactly zero, then refuses the next unit', async () => {
    await expect(reserveStock(col, 'widget', 10)).resolves.toBe(true)
    await expect(reserveStock(col, 'widget', 1)).resolves.toBe(false)
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc?.stock).toBe(0)
  })

  it('returns false for insufficient stock and for an unknown sku, writing nothing', async () => {
    await expect(reserveStock(col, 'widget', 11)).resolves.toBe(false)
    await expect(reserveStock(col, 'ghost', 1)).resolves.toBe(false)
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc?.stock).toBe(10)
  })

  it('rejects zero, negative, and fractional quantities with a RangeError', async () => {
    await expect(reserveStock(col, 'widget', 0)).rejects.toThrow(RangeError)
    await expect(reserveStock(col, 'widget', -2)).rejects.toThrow(RangeError)
    await expect(reserveStock(col, 'widget', 1.5)).rejects.toThrow(RangeError)
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc?.stock).toBe(10)
  })

  it('RACE: concurrent reservations never oversell — final stock = initial − successes × qty', async () => {
    // stock 7, ten callers each want 2: only 3 can win (7 → 5 → 3 → 1, and 1 < 2).
    await col.updateOne({ _id: 'widget' }, { $set: { stock: 7 } })
    const results = await Promise.all(
      Array.from({ length: 10 }, () => reserveStock(col, 'widget', 2)),
    )
    const successes = results.filter(Boolean).length
    expect(successes).toBe(3)
    const doc = await col.findOne({ _id: 'widget' })
    expect(doc?.stock).toBe(7 - successes * 2)
    expect(doc?.stock).toBeGreaterThanOrEqual(0)
  })
})
