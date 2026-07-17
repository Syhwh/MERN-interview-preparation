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
 * the error handler). Returns an ordinary Express handler.
 */
export function asyncHandler(_fn: AsyncRequestHandler): RequestHandler {
  throw new Error('Not implemented')
}

/** Terminal middleware for unmatched routes → 404 JSON. */
export const notFoundHandler: RequestHandler = () => {
  throw new Error('Not implemented')
}

/**
 * Central 4-arg error handler. Maps `HttpError` to its status; maps anything
 * else to a sanitized 500 (no internal detail leaked to the client).
 */
export const errorHandler: ErrorRequestHandler = () => {
  throw new Error('Not implemented')
}

/**
 * App wiring sample routes (including a sync-throw and an async-throw route),
 * the 404 catch-all, and the error handler. Never calls `app.listen`.
 */
export function createApp(): Express {
  throw new Error('Not implemented')
}
