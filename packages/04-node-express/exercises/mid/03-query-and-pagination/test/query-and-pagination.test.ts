import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Express } from 'express'
import { createApp } from '../src/index.js'
import type { Item } from '../src/index.js'

function makeItems(count: number): Item[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `id-${String(i).padStart(3, '0')}`,
    name: `item ${String(i).padStart(3, '0')}`,
    qty: count - i,
  }))
}

// Invalid-parameter policy is a learner decision (see DECISION.md): coerce/clamp to a
// safe value and serve 200, OR reject with 400 + an `issues` list. These helpers accept
// EITHER defensible branch — a coerce implementation and a 400 implementation both pass.
function expectClampedOr400(
  res: request.Response,
  clamped: { field: 'limit' | 'page'; value: number; length?: number },
): void {
  if (res.status === 400) {
    expect(Array.isArray(res.body.issues) || typeof res.body.error === 'object').toBe(true)
    return
  }
  expect(res.status).toBe(200)
  expect(res.body[clamped.field]).toBe(clamped.value)
  if (clamped.length !== undefined) expect(res.body.items).toHaveLength(clamped.length)
}

let app: Express
let source: Item[]

beforeEach(() => {
  source = makeItems(25)
  app = createApp(source)
})

describe('normal cases', () => {
  it('defaults to page 1 with a limit of 10 and correct totals', async () => {
    const res = await request(app).get('/items')
    expect(res.status).toBe(200)
    expect(res.body.page).toBe(1)
    expect(res.body.limit).toBe(10)
    expect(res.body.total).toBe(25)
    expect(res.body.totalPages).toBe(3)
    expect(res.body.items).toHaveLength(10)
  })

  it('returns the requested page slice', async () => {
    const res = await request(app).get('/items?page=2&limit=10')
    expect(res.body.page).toBe(2)
    expect(res.body.items).toHaveLength(10)
    expect(res.body.items[0].id).toBe('id-010')
    expect(res.body.items[9].id).toBe('id-019')
  })

  it('the last page carries the remainder', async () => {
    const res = await request(app).get('/items?page=3&limit=10')
    expect(res.body.items).toHaveLength(5)
    expect(res.body.items[0].id).toBe('id-020')
    expect(res.body.items[4].id).toBe('id-024')
  })

  it('sorts by a string field ascending and descending', async () => {
    const asc = await request(app).get('/items?sort=name:asc&limit=100')
    const ascNames = asc.body.items.map((i: Item) => i.name)
    expect(ascNames).toEqual([...ascNames].sort())

    const desc = await request(app).get('/items?sort=name:desc&limit=100')
    const descNames = desc.body.items.map((i: Item) => i.name)
    expect(descNames).toEqual([...ascNames].reverse())
  })

  it('sorts by a numeric field numerically (not lexically)', async () => {
    const res = await request(app).get('/items?sort=qty:asc&limit=100')
    const qtys = res.body.items.map((i: Item) => i.qty)
    expect(qtys[0]).toBe(1)
    expect(qtys[qtys.length - 1]).toBe(25)
    expect(qtys).toEqual([...qtys].sort((a: number, b: number) => a - b))
  })

  it('search filters by a case-insensitive substring of name and adjusts totals', async () => {
    const app2 = createApp([
      { id: 'a', name: 'Red Apple', qty: 1 },
      { id: 'b', name: 'green apple', qty: 2 },
      { id: 'c', name: 'Banana', qty: 3 },
    ])
    const res = await request(app2).get('/items?search=apple')
    expect(res.body.total).toBe(2)
    expect(res.body.items.map((i: Item) => i.id).sort()).toEqual(['a', 'b'])
  })

  it('combines search with pagination correctly', async () => {
    const many = Array.from({ length: 12 }, (_, i) => ({
      id: `m-${i}`,
      name: i % 2 === 0 ? `match ${i}` : `other ${i}`,
      qty: i,
    }))
    const res = await request(createApp(many)).get('/items?search=match&limit=4&page=2')
    expect(res.body.total).toBe(6) // 6 even indices match
    expect(res.body.totalPages).toBe(2)
    expect(res.body.items).toHaveLength(2)
  })
})

describe('edge cases', () => {
  it('clamps limit above the max down to 100 (or rejects with 400)', async () => {
    const res = await request(createApp(makeItems(150))).get('/items?limit=999')
    expectClampedOr400(res, { field: 'limit', value: 100, length: 100 })
  })

  it('clamps limit below the min up to 1 (or rejects with 400)', async () => {
    const res = await request(app).get('/items?limit=0')
    expectClampedOr400(res, { field: 'limit', value: 1, length: 1 })
  })

  it('coerces a non-numeric limit back to the default of 10 (or rejects with 400)', async () => {
    const res = await request(app).get('/items?limit=abc')
    expectClampedOr400(res, { field: 'limit', value: 10, length: 10 })
  })

  it('coerces an invalid page (0, negative, non-numeric) back to page 1 (or rejects with 400)', async () => {
    for (const bad of ['0', '-3', 'abc']) {
      const res = await request(app).get(`/items?page=${bad}`)
      if (res.status === 400) {
        expect(Array.isArray(res.body.issues) || typeof res.body.error === 'object').toBe(true)
        continue
      }
      expect(res.body.page).toBe(1)
      expect(res.body.items[0].id).toBe('id-000')
    }
  })

  it('a page beyond the last is an empty slice but still echoes the request', async () => {
    const res = await request(app).get('/items?page=99&limit=10')
    expect(res.status).toBe(200)
    expect(res.body.page).toBe(99)
    expect(res.body.total).toBe(25)
    expect(res.body.totalPages).toBe(3)
    expect(res.body.items).toEqual([])
  })

  it('an empty source yields total 0 and totalPages 0', async () => {
    const res = await request(createApp([])).get('/items')
    expect(res.body.total).toBe(0)
    expect(res.body.totalPages).toBe(0)
    expect(res.body.items).toEqual([])
  })

  it('an unknown sort field is ignored (original order preserved)', async () => {
    const res = await request(app).get('/items?sort=bogus:asc&limit=100')
    expect(res.body.items.map((i: Item) => i.id)).toEqual(source.map((i) => i.id))
  })

  it('a malformed sort direction is ignored', async () => {
    const res = await request(app).get('/items?sort=name:sideways&limit=100')
    expect(res.body.items.map((i: Item) => i.id)).toEqual(source.map((i) => i.id))
  })

  it('does not mutate the injected source array', async () => {
    const before = source.map((i) => i.id)
    await request(app).get('/items?sort=name:desc&limit=100')
    expect(source.map((i) => i.id)).toEqual(before)
  })
})
