import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Express, Request, Response } from 'express'
import { createApp, requestId } from '../src/index.js'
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

describe('untrusted X-Request-Id hardening', () => {
  const UUID_RE = /^[0-9a-f-]{36}$/

  it('never reflects an id containing CRLF — header-injection attempt is replaced', () => {
    // A raw CRLF cannot traverse a real HTTP client/parser, so drive the
    // middleware directly to prove the sanitizer catches it at the source
    // (a proxy or non-HTTP transport could hand it such a value).
    const middleware = requestId()
    const headers: Record<string, string> = {}
    const req = {
      header: () => 'evil\r\nX-Injected: 1',
    } as unknown as Request
    const res = {
      setHeader: (name: string, value: string) => {
        headers[name] = value
      },
    } as unknown as Response
    let nextCalled = false

    middleware(req, res, () => {
      nextCalled = true
    })

    expect(nextCalled).toBe(true)
    const echoed = headers['X-Request-Id'] ?? headers['x-request-id']
    expect(echoed).toBeDefined()
    expect(echoed).not.toContain('\r')
    expect(echoed).not.toContain('\n')
    expect(echoed).toMatch(UUID_RE)
    expect(req.requestId).toBe(echoed)
  })

  it('replaces an injection-flavored id (encoded CRLF, colon, space) end-to-end', async () => {
    const res = await request(app)
      .get('/whoami')
      .set('X-Request-Id', 'evil%0d%0aSet-Cookie: pwn=1')
    expect(res.status).toBe(200)
    expect(res.headers['set-cookie']).toBeUndefined()
    expect(res.headers['x-request-id']).toMatch(UUID_RE)
    expect(res.body.requestId).toBe(res.headers['x-request-id'])
  })

  it('replaces an oversized id instead of reflecting it', async () => {
    const res = await request(app)
      .get('/ping')
      .set('X-Request-Id', 'a'.repeat(4096))
    expect(res.status).toBe(200)
    const id = res.headers['x-request-id']
    expect(id).toBeDefined()
    expect(id!.length).toBeLessThanOrEqual(128)
    expect(id).toMatch(UUID_RE)
  })

  it('passes ordinary ids through unchanged, including dots and underscores', async () => {
    const res = await request(app).get('/whoami').set('X-Request-Id', 'svc-A_1.42')
    expect(res.headers['x-request-id']).toBe('svc-A_1.42')
    expect(res.body.requestId).toBe('svc-A_1.42')
  })
})
