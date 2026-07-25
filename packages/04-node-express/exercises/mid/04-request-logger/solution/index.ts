import { randomUUID } from 'node:crypto'
import express from 'express'
import type { Express, RequestHandler } from 'express'

/** One structured log record, emitted after a response finishes. */
export interface LogEntry {
  method: string
  path: string
  statusCode: number
  durationMs: number
}

/** The sink the logger writes to. Inject an array-push spy in tests. */
export interface Logger {
  log(entry: LogEntry): void
}

// Make the assigned request id visible to downstream handlers in a typed way.
declare global {
  namespace Express {
    interface Request {
      requestId?: string
    }
  }
}

/**
 * Middleware that records a `LogEntry` into `logger` once the response has
 * finished. Timing starts when the request enters and is read on the `finish`
 * event, so `statusCode` and `durationMs` reflect the completed response.
 */
export function requestLogger(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const start = process.hrtime.bigint()
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6
      logger.log({
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs,
      })
    })
    next()
  }
}

// An incoming X-Request-Id is attacker-controlled input that we reflect into a
// response header and into every log line. Reuse it only when it is modest in
// size and id-shaped; anything else (control chars, header-delimiter chars,
// oversized values) is replaced with a generated id — never reflected.
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/

/**
 * Middleware that assigns a request id — reusing a safe, non-empty incoming
 * `X-Request-Id` (≤128 chars of `[A-Za-z0-9._-]`), otherwise generating a
 * UUID — stores it on `req.requestId`, and echoes it in the `X-Request-Id`
 * response header.
 */
export function requestId(): RequestHandler {
  return (req, res, next) => {
    const incoming = req.header('x-request-id')
    const id = incoming !== undefined && SAFE_REQUEST_ID.test(incoming) ? incoming : randomUUID()
    req.requestId = id
    res.setHeader('X-Request-Id', id)
    next()
  }
}

/**
 * App wiring `requestId` (first, so every downstream sees the id) and
 * `requestLogger`, plus a few sample routes. Never calls `app.listen`.
 */
export function createApp(logger: Logger): Express {
  const app = express()

  app.use(requestId())
  app.use(requestLogger(logger))

  app.get('/ping', (_req, res) => {
    res.json({ pong: true })
  })

  // Echoes the assigned id so req attachment is observable end-to-end.
  app.get('/whoami', (req, res) => {
    res.json({ requestId: req.requestId })
  })

  // A non-2xx route, to prove the logged statusCode reflects the real response.
  app.get('/teapot', (_req, res) => {
    res.status(418).json({ error: 'no coffee here' })
  })

  return app
}
