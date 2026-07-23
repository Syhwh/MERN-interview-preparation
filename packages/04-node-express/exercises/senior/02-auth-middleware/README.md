# 02 — Signed-Token Auth Middleware

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: node:crypto, HMAC, timing-safe comparison, Express 5 middleware, error handling

## Statement

Your platform team needs a stateless auth layer for internal services — and the
security review banned "grab a JWT lib and hope": you must own every line of the
token path. The token format is deliberately **JWT-shaped**
(`base64url(header).base64url(payload).base64url(signature)`, HMAC-SHA256), so it's
debuggable with standard tooling, but the implementation is yours, built on
`node:crypto` alone.

```ts
signToken(payload: Record<string, unknown>, secret: string, options: { expiresInMs: number }): string
verifyToken(token: string, secret: string): VerifyResult
// VerifyResult = { ok: true; payload: AuthPayload }
//              | { ok: false; reason: 'malformed' | 'bad-signature' | 'expired' }
```

On top of that, the Express integration: `requireAuth(secret)` guards routes,
`requireRole(role)` layers RBAC on top, `getAuth(req)` gives handlers **typed** access
to the verified payload (no `(req as any).user`), and a central `errorHandler` turns
known errors into clean JSON while making sure unknown errors never leak internals.
`createApp(secret)` wires up sample routes proving it all composes — including that
**Express 5 forwards rejected async handlers to the error handler natively** (no
wrapper utilities, no try/catch boilerplate).

## Requirements

1. `signToken` produces `header.payload.signature`, each segment base64url. Header is
   `{"alg":"HS256","typ":"JWT"}`. The stored claims are the caller's payload plus
   `exp: Date.now() + expiresInMs` (epoch **milliseconds**; ours, not RFC 7519 — a
   caller-supplied `exp` is overwritten). Signature: HMAC-SHA256 of
   `header + '.' + payload` keyed by `secret`, base64url-encoded.
2. `verifyToken` returns a discriminated union — it never throws:
   - `'malformed'`: not exactly 3 non-empty segments, payload isn't valid JSON,
     isn't a plain object, or lacks a numeric `exp`
   - `'bad-signature'`: HMAC mismatch, compared with `crypto.timingSafeEqual`.
     A length mismatch (which makes `timingSafeEqual` throw) must be handled and
     reported as `'bad-signature'`, not an exception
   - `'expired'`: signature is valid and `Date.now() >= exp`
   - Check order matters: **verify the signature before trusting the payload bytes**.
3. `requireAuth(secret)` reads `Authorization: Bearer <token>`. On missing header,
   wrong scheme, or empty token → 401 with reason `'missing'`. On verification failure
   → 401 with the verifier's reason. Every 401 sets `WWW-Authenticate: Bearer` and a
   body `{ error: { message: 'Unauthorized', status: 401, reason } }`. On success it
   records the payload for `getAuth` and calls `next()`.
4. `getAuth(req)` returns the verified `AuthPayload` for a request that passed
   `requireAuth` — typed, no `any`, no ad-hoc property stuffing. Called on a request
   that never passed `requireAuth`, it throws an `HttpError(401)`.
5. `requireRole(role)` (mounted after `requireAuth`): 403 with
   `{ error: { message, status: 403 } }` unless `payload.roles` is an array containing
   `role`.
6. `HttpError` is an `Error` subclass carrying `status`. The central `errorHandler`
   (4-arg middleware) maps `HttpError` → its status with
   `{ error: { message, status } }`, and **anything else** → 500 with the fixed body
   `{ error: { message: 'Internal Server Error', status: 500 } }` — the real error
   message must not leak to the client.
7. `createApp(secret)` wires: `GET /public` (open), `GET /me` (auth → echoes
   `{ payload }`), `GET /admin` (auth + role `'admin'`), and `GET /boom` — an `async`
   handler that throws, proving Express 5's native async error propagation reaches
   `errorHandler`. No `app.listen` anywhere.

## Edge cases you must handle

- Tampered payload (re-encoded without re-signing) → `bad-signature`
- Tampered signature (one flipped character) → `bad-signature`
- Token signed with a different secret → `bad-signature`
- Truncated signature → `bad-signature` (no `timingSafeEqual` length exception)
- Garbage / 2-segment token → `malformed`
- Valid signature over a non-object payload (e.g. a JSON array) → `malformed`
- Valid signature but non-numeric `exp` → `malformed`
- `expiresInMs <= 0` → verification immediately `expired`
- Boundary: a token is expired at **exactly** `exp` (`Date.now() >= exp`)
- `Authorization: Basic ...` (wrong scheme) → 401 `'missing'`
- Async handler rejection → 500 through the central handler, message sanitized

## Constraints

- `node:crypto` only for the token layer — no `jsonwebtoken`, no `jose`.
- No `any`, no `@ts-ignore`, no `declare global` needed — `getAuth` must be typed by
  construction (hint: a module-level `WeakMap<Request, AuthPayload>` works well).
- Signature comparison must be constant-time (`crypto.timingSafeEqual`).
- Middleware must not throw strings or swallow errors; everything unexpected funnels
  to `errorHandler`.

## Example

```ts
const token = signToken({ sub: 'u1', roles: ['admin'] }, 's3cret', { expiresInMs: 60_000 })
verifyToken(token, 's3cret')   // { ok: true, payload: { sub: 'u1', roles: ['admin'], exp: 17... } }
verifyToken(token, 'wrong')    // { ok: false, reason: 'bad-signature' }

const app = createApp('s3cret')
// GET /me  Authorization: Bearer <token>  → 200 { payload: {...} }
// GET /me  (no header)                    → 401 + WWW-Authenticate: Bearer
```

## What a senior answer looks like

- Verifies the signature **before** parsing the payload — untrusted bytes get no
  influence until authenticated; can explain why `expired` still implies "was signed
  by us"
- Handles the `timingSafeEqual` length precondition without a try/catch crutch, and
  can articulate what timing attacks the constant-time comparison prevents
- Returns a discriminated union from `verifyToken` instead of throwing — verification
  failure is an expected outcome, not an exception
- Attaches request state via a typed accessor (WeakMap or `res.locals` with a helper)
  instead of `(req as any).user`, and can discuss the declaration-merging alternative
- Central error handler distinguishes *known* (`HttpError`) from *unknown* errors and
  never reflects unknown messages to clients; checks `res.headersSent`
- Leans on Express 5's native async rejection forwarding — and says so — instead of
  wrapping every handler in `catchAsync`

## Run

- `pnpm vitest run packages/04-node-express/exercises/senior/02-auth-middleware` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/senior/02-auth-middleware` verifies the reference.
