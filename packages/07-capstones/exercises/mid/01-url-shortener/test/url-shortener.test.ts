import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import type { Express } from 'express'
import { createApp, createInMemoryStore } from '../src/index.js'

let app: Express

beforeEach(() => {
  app = createApp(createInMemoryStore())
})

/** Shorten a URL and return its generated code (fails loudly on a non-201). */
async function shorten(url: string): Promise<{ code: string; shortUrl: string }> {
  const res = await request(app).post('/shorten').send({ url })
  if (res.status !== 201) {
    throw new Error(`expected 201, got ${res.status}: ${JSON.stringify(res.body)}`)
  }
  return res.body
}

describe('url shortener — normal cases', () => {
  it('shorten → redirect → stats happy path', async () => {
    const target = 'https://example.com/some/deep/path?q=1'
    const { code, shortUrl } = await shorten(target)

    expect(code).toBeTruthy()
    expect(shortUrl).toMatch(/^https?:\/\//)
    expect(shortUrl.endsWith(`/${code}`)).toBe(true)

    const redirect = await request(app).get(`/${code}`)
    expect(redirect.status).toBe(302)
    expect(redirect.headers.location).toBe(target)

    const stats = await request(app).get(`/api/${code}/stats`)
    expect(stats.status).toBe(200)
    expect(stats.body).toMatchObject({ code, url: target, clicks: 1 })
    expect(typeof stats.body.createdAt).toBe('string')
    expect(Number.isNaN(Date.parse(stats.body.createdAt))).toBe(false)
  })

  it('counts a click on every redirect', async () => {
    const { code } = await shorten('https://example.com/')

    let stats = await request(app).get(`/api/${code}/stats`)
    expect(stats.body.clicks).toBe(0)

    await request(app).get(`/${code}`)
    await request(app).get(`/${code}`)
    await request(app).get(`/${code}`)

    stats = await request(app).get(`/api/${code}/stats`)
    expect(stats.body.clicks).toBe(3)
  })

  it('a code resolves to the same URL repeatedly (code stability)', async () => {
    const target = 'https://stable.example.com/'
    const { code } = await shorten(target)

    const first = await request(app).get(`/${code}`)
    const second = await request(app).get(`/${code}`)
    expect(first.status).toBe(302)
    expect(second.status).toBe(302)
    expect(first.headers.location).toBe(target)
    expect(second.headers.location).toBe(target)
  })

  it('distinct URLs get distinct codes', async () => {
    const a = await shorten('https://a.example.com/')
    const b = await shorten('https://b.example.com/')
    expect(a.code).not.toBe(b.code)
  })

  it('accepts plain http URLs', async () => {
    const { code } = await shorten('http://insecure.example.com/x')
    const redirect = await request(app).get(`/${code}`)
    expect(redirect.status).toBe(302)
    expect(redirect.headers.location).toBe('http://insecure.example.com/x')
  })
})

describe('url shortener — edge cases', () => {
  it('rejects a non-URL string with 400 and issues', async () => {
    const res = await request(app).post('/shorten').send({ url: 'not a url' })
    expect(res.status).toBe(400)
    expect(Array.isArray(res.body.issues)).toBe(true)
    const paths = res.body.issues.map((issue: { path: unknown[] }) => issue.path.join('.'))
    expect(paths).toContain('url')
  })

  it('rejects a non-http(s) protocol (e.g. ftp) with 400', async () => {
    const res = await request(app).post('/shorten').send({ url: 'ftp://files.example.com/a' })
    expect(res.status).toBe(400)
    expect(Array.isArray(res.body.issues)).toBe(true)
  })

  it('rejects a missing url field with 400', async () => {
    const res = await request(app).post('/shorten').send({})
    expect(res.status).toBe(400)
    expect(res.body.error).toBeTruthy()
  })

  it('returns 404 JSON when redirecting an unknown code', async () => {
    const res = await request(app).get('/does-not-exist')
    expect(res.status).toBe(404)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error).toBeTruthy()
  })

  it('returns 404 JSON for stats on an unknown code', async () => {
    const res = await request(app).get('/api/does-not-exist/stats')
    expect(res.status).toBe(404)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error).toBeTruthy()
  })

  it('does not count a click when the code is unknown', async () => {
    const known = await shorten('https://example.com/')
    await request(app).get('/never-created')
    const stats = await request(app).get(`/api/${known.code}/stats`)
    expect(stats.body.clicks).toBe(0)
  })

  it('returns 400 (not a crash) on a malformed JSON body', async () => {
    const res = await request(app)
      .post('/shorten')
      .set('content-type', 'application/json')
      .send('{"url": "https://example.com"') // truncated JSON
    expect(res.status).toBe(400)
    expect(res.body.error).toBeTruthy()
  })
})
