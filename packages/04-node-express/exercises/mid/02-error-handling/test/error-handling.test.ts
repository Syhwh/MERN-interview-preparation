import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import express from 'express'
import type { ErrorRequestHandler, Express } from 'express'
import { HttpError, asyncHandler, createApp, errorHandler, notFoundHandler } from '../src/index.js'

let app: Express

beforeEach(() => {
  app = createApp()
})

describe('normal cases', () => {
  it('a healthy route responds normally', async () => {
    const res = await request(app).get('/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok' })
  })

  it('a sync-thrown HttpError maps to its status and message', async () => {
    const res = await request(app).get('/bad-request')
    expect(res.status).toBe(400)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error.status).toBe(400)
    expect(res.body.error.message).toBe('Bad request from a sync route')
  })

  it('an async-thrown HttpError is forwarded and maps to its status', async () => {
    const res = await request(app).get('/missing')
    expect(res.status).toBe(404)
    expect(res.body.error).toEqual({ message: 'Resource not found', status: 404 })
  })

  it('HttpError carries the status code it was constructed with', () => {
    const err = new HttpError(422, 'unprocessable')
    expect(err.statusCode).toBe(422)
    expect(err.message).toBe('unprocessable')
    expect(err).toBeInstanceOf(Error)
  })
})

describe('edge cases', () => {
  it('an unknown error becomes a sanitized 500 that leaks nothing', async () => {
    const res = await request(app).get('/boom')
    expect(res.status).toBe(500)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error.status).toBe(500)
    // The generic message must not expose the internal error text.
    expect(res.body.error.message).toBe('Internal Server Error')
    expect(JSON.stringify(res.body)).not.toMatch(/secret db credential/)
  })

  it('an unmatched route returns a JSON 404 envelope (no HTML error page)', async () => {
    const res = await request(app).get('/no/such/route')
    expect(res.status).toBe(404)
    expect(res.headers['content-type']).toMatch(/application\/json/)
    expect(res.body.error).toEqual({ message: 'Not Found', status: 404 })
  })

  it('asyncHandler forwards a rejected promise to the error handler', async () => {
    // Build a minimal app to prove the wrapper works in isolation.
    const probe = express()
    probe.get(
      '/x',
      asyncHandler(async () => {
        throw new HttpError(418, "I'm a teapot")
      }),
    )
    probe.use(notFoundHandler)
    probe.use(errorHandler)

    const res = await request(probe).get('/x')
    expect(res.status).toBe(418)
    expect(res.body.error.message).toBe("I'm a teapot")
  })

  it('delegates to next(err) when headers were already sent — no double-send crash', async () => {
    // A handler that starts streaming the response (flushing the headers) and
    // THEN fails. errorHandler cannot rewrite a response that already started:
    // the mandated headersSent guard must delegate the ORIGINAL error to
    // next(err) instead of attempting res.status().json() — which would throw
    // ERR_HTTP_HEADERS_SENT inside the error handler.
    const probe = express()
    let delegated: unknown
    probe.get('/partial', (_req, res, next) => {
      res.setHeader('Content-Type', 'text/plain')
      res.write('partial-')
      next(new Error('failed after the response started'))
    })
    probe.use(errorHandler)
    // Sentinel error middleware mounted AFTER the funnel: it receives whatever
    // errorHandler forwarded. With a correct guard that is the original error;
    // without the guard it would be the ERR_HTTP_HEADERS_SENT thrown by the
    // doomed re-send attempt.
    const sentinel: ErrorRequestHandler = (err, _req, res, _next) => {
      delegated = err
      res.end('finalized')
    }
    probe.use(sentinel)

    const res = await request(probe).get('/partial')
    expect(res.status).toBe(200) // headers were flushed before the failure
    expect(res.text).toBe('partial-finalized')
    expect(delegated).toBeInstanceOf(Error)
    expect((delegated as Error).message).toBe('failed after the response started')
    expect(String((delegated as Error).message)).not.toMatch(/headers.*sent/i)
  })

  it('asyncHandler passes through a resolving handler untouched', async () => {
    const probe = express()
    probe.get(
      '/ok',
      asyncHandler(async (_req, res) => {
        res.json({ ok: true })
      }),
    )
    probe.use(errorHandler)

    const res = await request(probe).get('/ok')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })
})
