import type { Express, NextFunction, Request, RequestHandler, Response } from 'express'

/** Verified claims of a token. `exp` is epoch milliseconds. */
export interface AuthPayload {
  readonly exp: number
  readonly [claim: string]: unknown
}

export type VerifyFailureReason = 'malformed' | 'bad-signature' | 'expired'

export type VerifyResult =
  | { ok: true; payload: AuthPayload }
  | { ok: false; reason: VerifyFailureReason }

/**
 * Error with an HTTP status. The central errorHandler maps it to
 * `{ error: { message, status } }`. (Provided — not part of the exercise.)
 */
export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/**
 * Sign a JWT-shaped token: base64url(header).base64url(claims).base64url(sig)
 * with HMAC-SHA256. Claims are `payload` plus `exp: Date.now() + expiresInMs`
 * (epoch ms; overwrites any caller-supplied `exp`).
 */
export function signToken(
  payload: Record<string, unknown>,
  secret: string,
  options: { expiresInMs: number },
): string {
  throw new Error('Not implemented')
}

/**
 * Verify a token. Never throws — returns a discriminated union.
 * Signature is checked (timing-safe) BEFORE the payload is parsed or trusted.
 */
export function verifyToken(token: string, secret: string): VerifyResult {
  throw new Error('Not implemented')
}

/**
 * Typed access to the payload recorded by requireAuth for this request.
 * Throws HttpError(401) if the request never passed requireAuth.
 */
export function getAuth(req: Request): AuthPayload {
  throw new Error('Not implemented')
}

/**
 * Authorization: Bearer <token> guard. 401 + `WWW-Authenticate: Bearer` with
 * `{ error: { message, status, reason } }` on missing/malformed/bad-signature/
 * expired; records the payload for getAuth and next()s on success.
 */
export function requireAuth(secret: string): RequestHandler {
  throw new Error('Not implemented')
}

/**
 * RBAC guard, mounted after requireAuth: 403 unless payload.roles is an array
 * containing `role`.
 */
export function requireRole(role: string): RequestHandler {
  throw new Error('Not implemented')
}

/**
 * Central 4-arg error middleware: HttpError → its status/message as JSON;
 * anything else → 500 with a fixed body that leaks nothing.
 */
export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  throw new Error('Not implemented')
}

/**
 * Sample app: GET /public, GET /me (auth), GET /admin (auth + role 'admin'),
 * GET /boom (async throw — Express 5 forwards the rejection to errorHandler
 * natively). Never calls app.listen.
 */
export function createApp(secret: string): Express {
  throw new Error('Not implemented')
}
