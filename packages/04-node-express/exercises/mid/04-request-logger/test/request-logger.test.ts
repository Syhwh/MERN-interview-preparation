import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Express } from 'express'
import { createApp } from '../src/index.js'
import type { LogEntry, Logger } from '../src/index.js'

let entries: LogEntry[]
let logger: Logger
let app: Express

beforeEach(() => {
  entries = []
  logger = { log: (entry) => entries.push(entry) }
  app = createApp(logger)
})

describe('normal cases', () => {
  it('records one entry per request with method, path, and status', async () => {
    await request(app).get('/ping').expect(200)
    expect(entries).toHaveLength(1)
    const entry = entries[0]
    expect(entry).toBeDefined()
    expect(entry?.method).toBe('GET')
    expect(entry?.path).toBe('/ping')
    expect(entry?.statusCode).toBe(200)
  })

  it('captures a non-2xx status code', async () => {
    await request(app).get('/teapot').expect(418)
    expect(entries[0]?.statusCode).toBe(418)
  })

  it('records durationMs as a non-negative number', async () => {
    await request(app).get('/ping')
    const { durationMs } = entries[0] ?? { durationMs: -1 }
    expect(typeof durationMs).toBe('number')
    expect(Number.isNaN(durationMs)).toBe(false)
    expect(durationMs).toBeGreaterThanOrEqual(0)
  })

  it('logs the path without the query string', async () => {
    await request(app).get('/ping?foo=bar&baz=1')
    expect(entries[0]?.path).toBe('/ping')
  })

  it('records an entry per request across several requests', async () => {
    await request(app).get('/ping')
    await request(app).get('/teapot')
    await request(app).get('/whoami')
    expect(entries.map((e) => e.path)).toEqual(['/ping', '/teapot', '/whoami'])
  })

  it('generates an X-Request-Id header when none is provided', async () => {
    const res = await request(app).get('/ping')
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('attaches the id to req and it matches the response header', async () => {
    const res = await request(app).get('/whoami')
    expect(res.body.requestId).toBe(res.headers['x-request-id'])
    expect(typeof res.body.requestId).toBe('string')
    expect(res.body.requestId.length).toBeGreaterThan(0)
  })
})

describe('edge cases', () => {
  it('echoes an incoming X-Request-Id instead of generating a new one', async () => {
    const res = await request(app).get('/whoami').set('X-Request-Id', 'trace-abc-123')
    expect(res.headers['x-request-id']).toBe('trace-abc-123')
    expect(res.body.requestId).toBe('trace-abc-123')
  })

  it('ignores a blank incoming X-Request-Id and generates a fresh one', async () => {
    const res = await request(app).get('/ping').set('X-Request-Id', '   ')
    const id = res.headers['x-request-id']
    expect(id).toMatch(/^[0-9a-f-]{36}$/)
    expect(id?.trim()).not.toBe('')
  })

  it('logs after the response finishes — the entry reflects the final status', async () => {
    // If the logger ran mid-handler, statusCode would be the default 200; the
    // 418 route proves the log is emitted on the finished response.
    await request(app).get('/teapot')
    expect(entries).toHaveLength(1)
    expect(entries[0]?.statusCode).toBe(418)
  })

  it('gives every request its own distinct generated id', async () => {
    const a = await request(app).get('/ping')
    const b = await request(app).get('/ping')
    expect(a.headers['x-request-id']).not.toBe(b.headers['x-request-id'])
  })
})
