import { createHmac } from 'node:crypto'
import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, getAuth, signToken, verifyToken } from '../src/index.js'

// Structural enforcement of the constant-time comparison: node:crypto is
// mocked with a passthrough whose timingSafeEqual is a spy, so tests can
// assert the implementation actually routes signature comparison through it
// (a string `===` comparison would never touch the spy).
const { timingSafeEqualSpy } = vi.hoisted(() => ({ timingSafeEqualSpy: vi.fn() }))

vi.mock('node:crypto', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:crypto')>()
  timingSafeEqualSpy.mockImplementation(actual.timingSafeEqual)
  return {
    ...actual,
    timingSafeEqual: timingSafeEqualSpy,
    default: { ...actual, timingSafeEqual: timingSafeEqualSpy },
  }
})

const SECRET = 'test-secret'

function bearer(token: string): string {
  return `Bearer ${token}`
}

/** Re-encode the payload segment with altered claims, keeping the old signature. */
function tamperPayload(token: string): string {
  const [header, payload, signature] = token.split('.') as [string, string, string]
  const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<
    string,
    unknown
  >
  claims['roles'] = ['admin']
  const forged = Buffer.from(JSON.stringify(claims)).toString('base64url')
  return `${header}.${forged}.${signature}`
}

/** Flip one character in the middle of the signature segment. */
function tamperSignature(token: string): string {
  const [header, payload, signature] = token.split('.') as [string, string, string]
  const flipped = signature[3] === 'A' ? 'B' : 'A'
  const mangled = signature.slice(0, 3) + flipped + signature.slice(4)
  return `${header}.${payload}.${mangled}`
}

/** Sign arbitrary raw claims (even non-objects) with a valid HMAC — bypasses signToken. */
function craftToken(rawClaims: unknown, secret: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
  const payload = Buffer.from(JSON.stringify(rawClaims)).toString('base64url')
  const signature = createHmac('sha256', secret)
    .update(`${header}.${payload}`)
    .digest()
    .toString('base64url')
  return `${header}.${payload}.${signature}`
}

afterEach(() => {
  vi.useRealTimers()
})

describe('normal cases', () => {
  it('signToken produces three non-empty base64url segments', () => {
    const token = signToken({ sub: 'u1' }, SECRET, { expiresInMs: 60_000 })
    const parts = token.split('.')
    expect(parts).toHaveLength(3)
    for (const part of parts) {
      expect(part).toMatch(/^[A-Za-z0-9_-]+$/)
    }
  })

  it('verifyToken round-trips the payload and adds a future exp', () => {
    const before = Date.now()
    const token = signToken({ sub: 'u1', roles: ['user'] }, SECRET, { expiresInMs: 60_000 })
    const result = verifyToken(token, SECRET)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.payload['sub']).toBe('u1')
      expect(result.payload['roles']).toEqual(['user'])
      expect(result.payload.exp).toBeGreaterThanOrEqual(before + 60_000)
    }
  })

  it('a caller-supplied exp claim is overwritten, not trusted', () => {
    const token = signToken({ sub: 'u1', exp: 1 }, SECRET, { expiresInMs: 60_000 })
    const result = verifyToken(token, SECRET)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.payload.exp).toBeGreaterThan(Date.now())
  })

  it('GET /public needs no token', async () => {
    await request(createApp(SECRET)).get('/public').expect(200, { ok: true })
  })

  it('GET /me returns the verified payload for a valid token', async () => {
    const token = signToken({ sub: 'u42' }, SECRET, { expiresInMs: 60_000 })
    const res = await request(createApp(SECRET)).get('/me').set('Authorization', bearer(token))
    expect(res.status).toBe(200)
    expect(res.body.payload.sub).toBe('u42')
    expect(typeof res.body.payload.exp).toBe('number')
  })

  it('GET /admin allows a token carrying the admin role', async () => {
    const token = signToken({ sub: 'root', roles: ['admin', 'user'] }, SECRET, {
      expiresInMs: 60_000,
    })
    await request(createApp(SECRET))
      .get('/admin')
      .set('Authorization', bearer(token))
      .expect(200, { ok: true, area: 'admin' })
  })
})

describe('edge cases', () => {
  it('a tampered payload (re-encoded, old signature) is bad-signature', () => {
    const token = signToken({ sub: 'u1', roles: ['user'] }, SECRET, { expiresInMs: 60_000 })
    expect(verifyToken(tamperPayload(token), SECRET)).toEqual({
      ok: false,
      reason: 'bad-signature',
    })
  })

  it('a tampered signature (one flipped char) is bad-signature over HTTP too', async () => {
    const token = signToken({ sub: 'u1' }, SECRET, { expiresInMs: 60_000 })
    const res = await request(createApp(SECRET))
      .get('/me')
      .set('Authorization', bearer(tamperSignature(token)))
    expect(res.status).toBe(401)
    expect(res.headers['www-authenticate']).toBe('Bearer')
    expect(res.body.error.reason).toBe('bad-signature')
  })

  it('a token signed with a different secret is bad-signature', () => {
    const token = signToken({ sub: 'u1' }, 'other-secret', { expiresInMs: 60_000 })
    expect(verifyToken(token, SECRET)).toEqual({ ok: false, reason: 'bad-signature' })
  })

  it('a truncated signature is bad-signature, not a timingSafeEqual crash', () => {
    const token = signToken({ sub: 'u1' }, SECRET, { expiresInMs: 60_000 })
    const [header, payload, signature] = token.split('.') as [string, string, string]
    const truncated = `${header}.${payload}.${signature.slice(0, 10)}`
    expect(() => verifyToken(truncated, SECRET)).not.toThrow()
    expect(verifyToken(truncated, SECRET)).toEqual({ ok: false, reason: 'bad-signature' })
  })

  it('garbage and 2-segment tokens are malformed', () => {
    expect(verifyToken('not-a-token', SECRET)).toEqual({ ok: false, reason: 'malformed' })
    expect(verifyToken('two.segments', SECRET)).toEqual({ ok: false, reason: 'malformed' })
    expect(verifyToken('..', SECRET)).toEqual({ ok: false, reason: 'malformed' })
  })

  it('a validly-signed non-object payload is malformed', () => {
    const token = craftToken(['not', 'an', 'object'], SECRET)
    expect(verifyToken(token, SECRET)).toEqual({ ok: false, reason: 'malformed' })
  })

  it('a validly-signed payload without numeric exp is malformed', () => {
    const token = craftToken({ sub: 'u1', exp: 'never' }, SECRET)
    expect(verifyToken(token, SECRET)).toEqual({ ok: false, reason: 'malformed' })
  })

  it('expiresInMs <= 0 verifies as expired', () => {
    const token = signToken({ sub: 'u1' }, SECRET, { expiresInMs: -1 })
    expect(verifyToken(token, SECRET)).toEqual({ ok: false, reason: 'expired' })
  })

  it('a token is expired at exactly exp, and the API reports it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] }) // only Date — sockets keep working
    vi.setSystemTime(new Date('2030-01-01T00:00:00Z'))
    const token = signToken({ sub: 'u1' }, SECRET, { expiresInMs: 60_000 })

    vi.setSystemTime(new Date('2030-01-01T00:00:59.999Z'))
    expect(verifyToken(token, SECRET).ok).toBe(true)

    vi.setSystemTime(new Date('2030-01-01T00:01:00Z'))
    expect(verifyToken(token, SECRET)).toEqual({ ok: false, reason: 'expired' })

    const res = await request(createApp(SECRET)).get('/me').set('Authorization', bearer(token))
    expect(res.status).toBe(401)
    expect(res.body.error.reason).toBe('expired')
    expect(res.headers['www-authenticate']).toBe('Bearer')
  })

  it('a missing Authorization header is 401 missing with WWW-Authenticate', async () => {
    const res = await request(createApp(SECRET)).get('/me')
    expect(res.status).toBe(401)
    expect(res.headers['www-authenticate']).toBe('Bearer')
    expect(res.body).toEqual({
      error: { message: 'Unauthorized', status: 401, reason: 'missing' },
    })
  })

  it('a wrong scheme (Basic) is 401 missing', async () => {
    const res = await request(createApp(SECRET))
      .get('/me')
      .set('Authorization', 'Basic dXNlcjpwYXNz')
    expect(res.status).toBe(401)
    expect(res.body.error.reason).toBe('missing')
  })

  it('an empty bearer token is 401 missing', async () => {
    const res = await request(createApp(SECRET)).get('/me').set('Authorization', 'Bearer ')
    expect(res.status).toBe(401)
    expect(res.body.error.reason).toBe('missing')
  })

  it('a valid token without the admin role gets 403 from /admin', async () => {
    const token = signToken({ sub: 'u1', roles: ['user'] }, SECRET, { expiresInMs: 60_000 })
    const res = await request(createApp(SECRET)).get('/admin').set('Authorization', bearer(token))
    expect(res.status).toBe(403)
    expect(res.body.error.status).toBe(403)
  })

  it('a token with no roles claim at all gets 403 from /admin', async () => {
    const token = signToken({ sub: 'u1' }, SECRET, { expiresInMs: 60_000 })
    const res = await request(createApp(SECRET)).get('/admin').set('Authorization', bearer(token))
    expect(res.status).toBe(403)
  })

  it('an async throw reaches the error handler and is sanitized to a fixed 500', async () => {
    const res = await request(createApp(SECRET)).get('/boom')
    expect(res.status).toBe(500)
    expect(res.body).toEqual({ error: { message: 'Internal Server Error', status: 500 } })
    expect(JSON.stringify(res.body)).not.toContain('kaboom')
    expect(JSON.stringify(res.body)).not.toContain('hunter2')
  })

  it('getAuth throws HttpError(401) for a request that never passed requireAuth', () => {
    const fakeReq = {} as Parameters<typeof getAuth>[0]
    expect(() => getAuth(fakeReq)).toThrow(/auth/i)
  })
})

describe('security hardening', () => {
  it('verifies signatures with timingSafeEqual (constant-time), not ===', async () => {
    // Accepting a valid token must flow through the constant-time comparison.
    timingSafeEqualSpy.mockClear()
    const token = signToken({ sub: 'u1' }, SECRET, { expiresInMs: 60_000 })
    expect(verifyToken(token, SECRET).ok).toBe(true)
    expect(timingSafeEqualSpy).toHaveBeenCalled()

    // Rejecting an equal-length forgery must ALSO flow through it — this is
    // the case a `===` shortcut would leak timing on.
    timingSafeEqualSpy.mockClear()
    expect(verifyToken(tamperSignature(token), SECRET)).toEqual({
      ok: false,
      reason: 'bad-signature',
    })
    expect(timingSafeEqualSpy).toHaveBeenCalled()

    // And the HTTP path uses the same verifier.
    timingSafeEqualSpy.mockClear()
    const res = await request(createApp(SECRET)).get('/me').set('Authorization', bearer(token))
    expect(res.status).toBe(200)
    expect(timingSafeEqualSpy).toHaveBeenCalled()
  })

  it('an alg-swapped header (alg: none) cannot bypass verification', async () => {
    // The token format carries an `alg` field in the header; the verifier must
    // never honor it — HS256 is fixed server-side.
    const token = signToken({ sub: 'u1', roles: ['admin'] }, SECRET, { expiresInMs: 60_000 })
    const [, payload, signature] = token.split('.') as [string, string, string]
    const noneHeader = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString(
      'base64url',
    )

    // Variant 1: alg swapped to "none", original signature kept → the signing
    // input changed, so the HMAC no longer matches.
    expect(verifyToken(`${noneHeader}.${payload}.${signature}`, SECRET)).toEqual({
      ok: false,
      reason: 'bad-signature',
    })

    // Variant 2: the classic alg:none attack — signature stripped entirely.
    expect(verifyToken(`${noneHeader}.${payload}.`, SECRET)).toEqual({
      ok: false,
      reason: 'malformed',
    })

    // End-to-end: the forged admin token gets 401, never admin access.
    const res = await request(createApp(SECRET))
      .get('/admin')
      .set('Authorization', bearer(`${noneHeader}.${payload}.${signature}`))
    expect(res.status).toBe(401)
    expect(res.headers['www-authenticate']).toBe('Bearer')
  })

  it('a 1MB token is rejected cleanly — no crash, no acceptance', async () => {
    // Unit level: ~1.2MB of token must neither throw nor validate.
    const huge = `${'a'.repeat(400_000)}.${'b'.repeat(400_000)}.${'c'.repeat(400_000)}`
    expect(() => verifyToken(huge, SECRET)).not.toThrow()
    const result = verifyToken(huge, SECRET)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(['malformed', 'bad-signature']).toContain(result.reason)

    // HTTP level: Node's parser caps a single header at ~16KB (a larger token
    // never reaches the middleware — the parser rejects it before Express),
    // so probe the app path with the largest token that fits: still a clean
    // 401 per the contract, and the app stays healthy afterwards.
    const app = createApp(SECRET)
    const big = `${'a'.repeat(4000)}.${'b'.repeat(4000)}.${'c'.repeat(4000)}`
    const res = await request(app).get('/me').set('Authorization', bearer(big))
    expect(res.status).toBe(401)
    expect(res.body.error.reason).toBe('bad-signature')
    await request(app).get('/public').expect(200, { ok: true })
  })
})
