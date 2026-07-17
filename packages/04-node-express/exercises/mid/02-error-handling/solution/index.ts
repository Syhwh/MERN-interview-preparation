import express from 'express'
import type {
  ErrorRequestHandler,
  Express,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from 'express'

/** An async route handler that may reject. */
export type AsyncRequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>

/**
 * An error that carries the HTTP status it should map to. Thrown from routes
 * (sync or async) and rendered by the central error handler.
 */
export class HttpError extends Error {
  readonly statusCode: number

  constructor(statusCode: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.statusCode = statusCode
  }
}

/**
 * Wrap an async handler so a rejected promise is forwarded to `next` (and thus
 * the error handler). Express 5 already forwards native rejections, but this
 * keeps the pattern explicit and portable — and it never double-calls `next`.
 */
export function asyncHandler(fn: AsyncRequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

/** Terminal middleware for unmatched routes → 404 JSON. */
export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { message: 'Not Found', status: 404 } })
}

/**
 * Central 4-arg error handler. Maps `HttpError` to its status; maps anything
 * else to a sanitized 500 so an unexpected error never leaks its message or
 * stack to the client.
 */
export const errorHandler: ErrorRequestHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  // If the response already started, we can't rewrite it — defer to Express.
  if (res.headersSent) {
    next(err)
    return
  }
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: { message: err.message, status: err.statusCode } })
    return
  }
  res.status(500).json({ error: { message: 'Internal Server Error', status: 500 } })
}

/**
 * App wiring sample routes (including a sync-throw and an async-throw route),
 * the 404 catch-all, and the error handler. Never calls `app.listen`.
 */
export function createApp(): Express {
  const app = express()
  app.use(express.json())

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  // Sync throw of an HttpError — Express 5 forwards sync throws natively.
  app.get('/bad-request', (_req, _res) => {
    throw new HttpError(400, 'Bad request from a sync route')
  })

  // Async throw of an HttpError — wrapped so the rejection reaches the funnel.
  app.get(
    '/missing',
    asyncHandler(async (_req, _res) => {
      await Promise.resolve()
      throw new HttpError(404, 'Resource not found')
    }),
  )

  // Unknown error carrying a sensitive message — must NOT reach the client.
  app.get(
    '/boom',
    asyncHandler(async (_req, _res) => {
      await Promise.resolve()
      throw new Error('secret db credential leaked in this message')
    }),
  )

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
