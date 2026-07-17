import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Express } from 'express'
import { createApp } from '../src/index.js'
import type { Item } from '../src/index.js'

let app: Express

beforeEach(() => {
  app = createApp()
})

async function createItem(body: Record<string, unknown>): Promise<Item> {
  const res = await request(app).post('/items').send(body)
  expect(res.status).toBe(201)
  return res.body as Item
}

describe('normal cases', () => {
  it('GET /items starts empty', async () => {
    const res = await request(app).get('/items')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body).toEqual([])
  })

  it('POST /items creates an item with a generated id and defaults qty to 0', async () => {
    const res = await request(app).post('/items').send({ name: 'widget' })
    expect(res.status).toBe(201)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(res.body.name).toBe('widget')
    expect(res.body.qty).toBe(0)
  })

  it('POST /items honors an explicit qty', async () => {
    const item = await createItem({ name: 'bolt', qty: 12 })
    expect(item.qty).toBe(12)
  })

  it('GET /items/:id returns the created item', async () => {
    const item = await createItem({ name: 'find me', qty: 3 })
    const res = await request(app).get(`/items/${item.id}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual(item)
  })

  it('GET /items lists all created items', async () => {
    await createItem({ name: 'a' })
    await createItem({ name: 'b' })
    const res = await request(app).get('/items')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    expect(res.body.map((i: Item) => i.name).sort()).toEqual(['a', 'b'])
  })

  it('PUT /items/:id replaces an existing item, keeping its id', async () => {
    const item = await createItem({ name: 'before', qty: 1 })
    const res = await request(app).put(`/items/${item.id}`).send({ name: 'after', qty: 9 })
    expect(res.status).toBe(200)
    expect(res.body.id).toBe(item.id)
    expect(res.body.name).toBe('after')
    expect(res.body.qty).toBe(9)
  })

  it('PUT replaces fully — an omitted qty resets to the default', async () => {
    const item = await createItem({ name: 'stock', qty: 50 })
    const res = await request(app).put(`/items/${item.id}`).send({ name: 'stock' })
    expect(res.status).toBe(200)
    expect(res.body.qty).toBe(0)
  })

  it('DELETE /items/:id removes the item and returns 204 with no body', async () => {
    const item = await createItem({ name: 'doomed' })
    const del = await request(app).delete(`/items/${item.id}`)
    expect(del.status).toBe(204)
    expect(del.text).toBe('')
    await request(app).get(`/items/${item.id}`).expect(404)
  })
})

describe('edge cases', () => {
  it.each([
    ['missing name', {}],
    ['empty name', { name: '' }],
    ['whitespace-only name', { name: '   ' }],
    ['non-string name', { name: 42 }],
    ['negative qty', { name: 'ok', qty: -1 }],
    ['fractional qty', { name: 'ok', qty: 1.5 }],
    ['non-number qty', { name: 'ok', qty: 'lots' }],
  ])('POST rejects %s with a 400 and a JSON error message', async (_label, body) => {
    const res = await request(app).post('/items').send(body)
    expect(res.status).toBe(400)
    expect(res.body.error.status).toBe(400)
    expect(typeof res.body.error.message).toBe('string')
    expect(res.body.error.message.length).toBeGreaterThan(0)
  })

  it('GET /items/:id on a missing id is a JSON 404', async () => {
    const res = await request(app).get('/items/nope')
    expect(res.status).toBe(404)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error).toEqual({ message: 'Item not found', status: 404 })
  })

  it('PUT on a missing id is a JSON 404', async () => {
    const res = await request(app).put('/items/nope').send({ name: 'ghost' })
    expect(res.status).toBe(404)
    expect(res.body.error.status).toBe(404)
  })

  it('PUT with an invalid body on an existing id is a 400', async () => {
    const item = await createItem({ name: 'target' })
    const res = await request(app).put(`/items/${item.id}`).send({ name: '' })
    expect(res.status).toBe(400)
  })

  it('DELETE is idempotent — deleting twice is 204 both times', async () => {
    const item = await createItem({ name: 'twice' })
    await request(app).delete(`/items/${item.id}`).expect(204)
    await request(app).delete(`/items/${item.id}`).expect(204)
  })

  it('DELETE on an id that never existed is still 204', async () => {
    await request(app).delete('/items/never').expect(204)
  })
})
