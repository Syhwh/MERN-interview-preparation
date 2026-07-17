import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Express } from 'express'
import { createApp, createInMemoryRepo } from '../src/index.js'
import type { Task } from '../src/index.js'

let app: Express

beforeEach(() => {
  app = createApp(createInMemoryRepo())
})

async function createTask(body: Record<string, unknown>): Promise<Task> {
  const res = await request(app).post('/tasks').send(body)
  expect(res.status).toBe(201)
  return res.body as Task
}

describe('normal cases', () => {
  it('POST creates a task with server-generated id/createdAt and defaults applied', async () => {
    const res = await request(app).post('/tasks').send({ title: 'ship it' })
    expect(res.status).toBe(201)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(res.body.title).toBe('ship it')
    expect(res.body.priority).toBe('med')
    expect(res.body.tags).toEqual([])
    expect(new Date(res.body.createdAt).getTime()).not.toBeNaN()
    expect(res.headers['location']).toBe(`/tasks/${res.body.id}`)
  })

  it('POST honors explicit priority and tags', async () => {
    const task = await createTask({ title: 'deploy', priority: 'high', tags: ['ops', 'urgent'] })
    expect(task.priority).toBe('high')
    expect(task.tags).toEqual(['ops', 'urgent'])
  })

  it('GET /tasks/:id returns the created entity', async () => {
    const task = await createTask({ title: 'find me' })
    const res = await request(app).get(`/tasks/${task.id}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual(task)
  })

  it('GET /tasks lists items with nextCursor null when everything fits', async () => {
    await createTask({ title: 'a' })
    await createTask({ title: 'b' })
    const res = await request(app).get('/tasks')
    expect(res.status).toBe(200)
    expect(res.body.items).toHaveLength(2)
    expect(res.body.nextCursor).toBeNull()
  })

  it('listing order is deterministic: createdAt, then id', async () => {
    const created: Task[] = []
    for (let i = 0; i < 8; i += 1) created.push(await createTask({ title: `t${i}` }))
    const expected = [...created]
      .sort((a, b) =>
        a.createdAt === b.createdAt
          ? a.id.localeCompare(b.id)
          : a.createdAt.localeCompare(b.createdAt),
      )
      .map((t) => t.id)
    const res = await request(app).get('/tasks?limit=100')
    expect(res.body.items.map((t: Task) => t.id)).toEqual(expected)
  })

  it('PATCH updates only the provided fields', async () => {
    const task = await createTask({ title: 'before', priority: 'low', tags: ['keep'] })
    const res = await request(app).patch(`/tasks/${task.id}`).send({ title: 'after' })
    expect(res.status).toBe(200)
    expect(res.body.title).toBe('after')
    expect(res.body.priority).toBe('low')
    expect(res.body.tags).toEqual(['keep'])
    expect(res.body.id).toBe(task.id)
    expect(res.body.createdAt).toBe(task.createdAt)
  })

  it('DELETE removes the task and returns 204 with no body', async () => {
    const task = await createTask({ title: 'doomed' })
    const del = await request(app).delete(`/tasks/${task.id}`)
    expect(del.status).toBe(204)
    expect(del.text).toBe('')
    await request(app).get(`/tasks/${task.id}`).expect(404)
  })

  it('walks 25 tasks in 3 pages of 10/10/5 with no overlap and no loss', async () => {
    const ids = new Set<string>()
    for (let i = 0; i < 25; i += 1) ids.add((await createTask({ title: `task ${i}` })).id)

    const seen = new Set<string>()
    let cursor: string | null = null
    const pageSizes: number[] = []
    for (let page = 0; page < 3; page += 1) {
      const url: string = cursor === null ? '/tasks?limit=10' : `/tasks?limit=10&cursor=${cursor}`
      const res = await request(app).get(url)
      expect(res.status).toBe(200)
      const items = res.body.items as Task[]
      pageSizes.push(items.length)
      for (const item of items) {
        expect(seen.has(item.id)).toBe(false) // no overlap
        seen.add(item.id)
      }
      cursor = res.body.nextCursor as string | null
    }
    expect(pageSizes).toEqual([10, 10, 5])
    expect(cursor).toBeNull()
    expect(seen).toEqual(ids) // no loss
  })

  it('filters by priority and tag, combinable, and pagination respects them', async () => {
    await createTask({ title: 'p1', priority: 'high', tags: ['infra'] })
    await createTask({ title: 'p2', priority: 'high', tags: ['web'] })
    await createTask({ title: 'p3', priority: 'low', tags: ['infra'] })
    await createTask({ title: 'p4', priority: 'high', tags: ['infra'] })

    const byPriority = await request(app).get('/tasks?priority=high')
    expect(byPriority.body.items.map((t: Task) => t.title).sort()).toEqual(['p1', 'p2', 'p4'])

    const byTag = await request(app).get('/tasks?tag=infra')
    expect(byTag.body.items.map((t: Task) => t.title).sort()).toEqual(['p1', 'p3', 'p4'])

    const combined = await request(app).get('/tasks?priority=high&tag=infra')
    expect(combined.body.items.map((t: Task) => t.title).sort()).toEqual(['p1', 'p4'])

    // Paginate within the filter: 2 matching pages of 1.
    const first = await request(app).get('/tasks?priority=high&tag=infra&limit=1')
    expect(first.body.items).toHaveLength(1)
    expect(first.body.nextCursor).not.toBeNull()
    const second = await request(app).get(
      `/tasks?priority=high&tag=infra&limit=1&cursor=${first.body.nextCursor}`,
    )
    expect(second.body.items).toHaveLength(1)
    expect(second.body.nextCursor).toBeNull()
    expect(second.body.items[0].id).not.toBe(first.body.items[0].id)
  })
})

describe('edge cases', () => {
  it.each([
    ['missing title', {}],
    ['empty title', { title: '' }],
    ['title over 200 chars', { title: 'x'.repeat(201) }],
    ['invalid priority', { title: 'ok', priority: 'urgent' }],
    ['11 tags', { title: 'ok', tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }],
    ['duplicate tags', { title: 'ok', tags: ['a', 'a'] }],
    ['unknown key', { title: 'ok', bogus: 1 }],
  ])('POST rejects %s with a 400 and issues', async (_label, body) => {
    const res = await request(app).post('/tasks').send(body)
    expect(res.status).toBe(400)
    expect(res.body.error.status).toBe(400)
    expect(Array.isArray(res.body.error.issues)).toBe(true)
    expect(res.body.error.issues.length).toBeGreaterThan(0)
  })

  it('validation issues carry dotted path and message', async () => {
    const res = await request(app).post('/tasks').send({ title: '' })
    expect(res.body.error.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: 'title', message: expect.any(String) }),
      ]),
    )
  })

  it('PATCH {} is rejected — at least one field required', async () => {
    const task = await createTask({ title: 'target' })
    const res = await request(app).patch(`/tasks/${task.id}`).send({})
    expect(res.status).toBe(400)
    expect(res.body.error.issues.length).toBeGreaterThan(0)
  })

  it('PATCH rejects unknown fields (strict schema)', async () => {
    const task = await createTask({ title: 'target' })
    const res = await request(app).patch(`/tasks/${task.id}`).send({ owner: 'me' })
    expect(res.status).toBe(400)
  })

  it('PATCH on a nonexistent id is a JSON 404', async () => {
    const res = await request(app)
      .patch('/tasks/00000000-0000-0000-0000-000000000000')
      .send({ title: 'ghost' })
    expect(res.status).toBe(404)
    expect(res.body.error).toEqual({ message: 'Task not found', status: 404 })
  })

  it('GET on a nonexistent id is a JSON 404', async () => {
    const res = await request(app).get('/tasks/00000000-0000-0000-0000-000000000000')
    expect(res.status).toBe(404)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error.message).toBe('Task not found')
  })

  it('DELETE is idempotent — deleting twice is 204 both times', async () => {
    const task = await createTask({ title: 'twice' })
    await request(app).delete(`/tasks/${task.id}`).expect(204)
    await request(app).delete(`/tasks/${task.id}`).expect(204)
  })

  it.each([['limit=0'], ['limit=101'], ['limit=abc']])(
    'GET /tasks?%s is a 400 with issues',
    async (query) => {
      const res = await request(app).get(`/tasks?${query}`)
      expect(res.status).toBe(400)
      expect(res.body.error.issues.length).toBeGreaterThan(0)
    },
  )

  it('an unknown cursor is a 400, not a crash or an empty page', async () => {
    await createTask({ title: 'exists' })
    const res = await request(app).get('/tasks?cursor=not-a-real-id')
    expect(res.status).toBe(400)
    expect(res.body.error.message).toMatch(/cursor/i)
  })

  it('a cursor outside the current filter is a 400', async () => {
    const low = await createTask({ title: 'low one', priority: 'low' })
    await createTask({ title: 'high one', priority: 'high' })
    const res = await request(app).get(`/tasks?priority=high&cursor=${low.id}`)
    expect(res.status).toBe(400)
  })

  it('malformed JSON body is a 400 JSON envelope, not a crash', async () => {
    const res = await request(app)
      .post('/tasks')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken"')
    expect(res.status).toBe(400)
    expect(res.body.error).toEqual({ message: 'Malformed JSON body', status: 400 })
  })

  it('unknown routes return a JSON 404 envelope', async () => {
    const res = await request(app).get('/nope/nothing/here')
    expect(res.status).toBe(404)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error).toEqual({ message: 'Not Found', status: 404 })
  })
})
