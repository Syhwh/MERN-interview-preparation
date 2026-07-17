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

/**
 * Middleware that records a `LogEntry` into `logger` once the response has
 * finished (so `statusCode` and duration are final).
 */
export function requestLogger(_logger: Logger): RequestHandler {
  throw new Error('Not implemented')
}

/**
 * Middleware that assigns a request id (reusing an incoming `X-Request-Id` when
 * present, otherwise generating one), stores it on `req`, and echoes it back in
 * the `X-Request-Id` response header.
 */
export function requestId(): RequestHandler {
  throw new Error('Not implemented')
}

/**
 * App wiring `requestId` + `requestLogger` and a few sample routes. Never calls
 * `app.listen`.
 */
export function createApp(_logger: Logger): Express {
  throw new Error('Not implemented')
}
