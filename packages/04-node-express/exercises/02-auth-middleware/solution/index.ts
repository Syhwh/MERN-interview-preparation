import { createHmac, timingSafeEqual } from 'node:crypto'
import express from 'express'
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

// The header never varies (we only ever do HS256), so precompute it. Note the
// verifier does NOT read the header's `alg` — the algorithm is fixed on our
// side, which is exactly what closes the classic JWT alg-confusion hole.
const HEADER_SEGMENT = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString(
  'base64url',
)

function hmacSha256(data: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(data).digest()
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
  const claims = { ...payload, exp: Date.now() + options.expiresInMs }
  const payloadSegment = Buffer.from(JSON.stringify(claims)).toString('base64url')
  const signingInput = `${HEADER_SEGMENT}.${payloadSegment}`
  const signature = hmacSha256(signingInput, secret).toString('base64url')
  return `${signingInput}.${signature}`
}

/**
 * Verify a token. Never throws — returns a discriminated union.
 * Signature is checked (timing-safe) BEFORE the payload is parsed or trusted.
 */
export function verifyToken(token: string, secret: string): VerifyResult {
  const parts = token.split('.')
  if (parts.length !== 3) return { ok: false, reason: 'malformed' }
  const [header, payload, signature] = parts
  if (!header || !payload || !signature) return { ok: false, reason: 'malformed' }

  const expected = hmacSha256(`${header}.${payload}`, secret)
  const provided = Buffer.from(signature, 'base64url')
  // timingSafeEqual throws on length mismatch — a differently-sized signature
  // is just a bad signature, and length is not a secret worth hiding.
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return { ok: false, reason: 'bad-signature' }
  }

  // Only now are the payload bytes trusted enough to parse.
  let claims: unknown
  try {
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  } catch {
    return { ok: false, reason: 'malformed' }
  }
  if (typeof claims !== 'object' || claims === null || Array.isArray(claims)) {
    return { ok: false, reason: 'malformed' }
  }
  const exp = (claims as Record<string, unknown>)['exp']
  if (typeof exp !== 'number') return { ok: false, reason: 'malformed' }

  if (Date.now() >= exp) return { ok: false, reason: 'expired' }
  return { ok: true, payload: claims as AuthPayload }
}

// Request → verified payload, without mutating req or fighting the type
// system. WeakMap keys don't retain the request after the response cycle.
const verifiedRequests = new WeakMap<Request, AuthPayload>()

/**
 * Typed access to the payload recorded by requireAuth for this request.
 * Throws HttpError(401) if the request never passed requireAuth.
 */
export function getAuth(req: Request): AuthPayload {
  const payload = verifiedRequests.get(req)
  if (payload === undefined) {
    throw new HttpError(401, 'Request has no verified auth context')
  }
  return payload
}

function sendUnauthorized(res: Response, reason: VerifyFailureReason | 'missing'): void {
  res
    .status(401)
    .set('WWW-Authenticate', 'Bearer')
    .json({ error: { message: 'Unauthorized', status: 401, reason } })
}

/**
 * Authorization: Bearer <token> guard. 401 + `WWW-Authenticate: Bearer` with
 * `{ error: { message, status, reason } }` on missing/malformed/bad-signature/
 * expired; records the payload for getAuth and next()s on success.
 */
export function requireAuth(secret: string): RequestHandler {
  return (req, res, next) => {
    const header = req.headers.authorization
    const token = header?.startsWith('Bearer ') === true ? header.slice('Bearer '.length) : ''
    if (token === '') {
      sendUnauthorized(res, 'missing')
      return
    }
    const result = verifyToken(token, secret)
    if (!result.ok) {
      sendUnauthorized(res, result.reason)
      return
    }
    verifiedRequests.set(req, result.payload)
    next()
  }
}

/**
 * RBAC guard, mounted after requireAuth: 403 unless payload.roles is an array
 * containing `role`.
 */
export function requireRole(role: string): RequestHandler {
  return (req, res, next) => {
    // getAuth throws HttpError(401) if requireAuth never ran — Express catches
    // sync middleware throws and routes them to the error handler.
    const payload = getAuth(req)
    const roles = payload['roles']
    if (!Array.isArray(roles) || !roles.includes(role)) {
      res.status(403).json({ error: { message: `Requires role '${role}'`, status: 403 } })
      return
    }
    next()
  }
}

/**
 * Central 4-arg error middleware: HttpError → its status/message as JSON;
 * anything else → 500 with a fixed body that leaks nothing.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err)
    return
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { message: err.message, status: err.status } })
    return
  }
  // Unknown error: log server-side if desired, but never reflect its message.
  res.status(500).json({ error: { message: 'Internal Server Error', status: 500 } })
}

/**
 * Sample app: GET /public, GET /me (auth), GET /admin (auth + role 'admin'),
 * GET /boom (async throw — Express 5 forwards the rejection to errorHandler
 * natively). Never calls app.listen.
 */
export function createApp(secret: string): Express {
  const app = express()

  app.get('/public', (_req, res) => {
    res.json({ ok: true })
  })

  app.get('/me', requireAuth(secret), (req, res) => {
    res.json({ payload: getAuth(req) })
  })

  app.get('/admin', requireAuth(secret), requireRole('admin'), (_req, res) => {
    res.json({ ok: true, area: 'admin' })
  })

  // Express 5: the rejected promise from an async handler is passed to the
  // error-handling middleware natively — no wrapper needed.
  app.get('/boom', async () => {
    throw new Error('kaboom: db password is hunter2')
  })

  app.use(errorHandler)
  return app
}
