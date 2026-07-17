# Solution notes — Signed-Token Auth Middleware

## Approach

The token layer is ~60 lines of `node:crypto`:

- **Sign**: serialize `{ ...payload, exp: Date.now() + expiresInMs }`, base64url the
  fixed header and the claims, HMAC-SHA256 the `header.payload` string, append the
  base64url digest. The header is a precomputed constant — we only ever do HS256.
- **Verify**, in a deliberate order:
  1. *Structure*: exactly 3 non-empty segments, else `malformed`.
  2. *Signature*: recompute the HMAC over the received `header.payload` **bytes as
     received** and compare with `timingSafeEqual`. Length is checked first because
     `timingSafeEqual` throws on unequal lengths — and signature length is public
     information, so the early exit leaks nothing.
  3. *Only then* parse the payload. JSON garbage, non-objects, or a missing/non-numeric
     `exp` are `malformed`; `Date.now() >= exp` is `expired`.

  Verifying before parsing means unauthenticated bytes never influence control flow
  beyond "reject" — `expired` is only ever reported for tokens *we actually signed*.

`verifyToken` returns a discriminated union instead of throwing: failed verification
is an expected, high-frequency outcome, and the union forces callers to handle every
reason at compile time.

The Express layer stores the verified payload in a **module-level
`WeakMap<Request, AuthPayload>`**. `getAuth(req)` is the only accessor: fully typed,
no `(req as any).user`, no global declaration merging, and the WeakMap can't leak
requests after the response cycle. Misuse (`getAuth` before `requireAuth`, or
`requireRole` mounted without `requireAuth`) degrades to a thrown `HttpError(401)`
that the central handler renders — safe by construction.

`errorHandler` is the single funnel: `HttpError` instances are "known" and render
their own status/message; everything else renders a **fixed** `Internal Server Error`
body. Express 5 forwards rejected async handlers to it natively, which `/boom`
demonstrates — no `catchAsync` wrappers anywhere.

## Key decisions & tradeoffs

- **WeakMap vs `declare global` augmentation of `Request`**: augmentation makes
  `req.user` ergonomic but lies to the compiler (the property exists only *after* the
  middleware) and leaks into every consumer of the type. The WeakMap accessor makes
  "verified" a runtime-checked capability. Tradeoff: one function call per access.
- **Why `timingSafeEqual` at all**: `===`/`Buffer.equals` short-circuit on the first
  differing byte, letting an attacker binary-search a valid signature byte by byte
  from response timings. Constant-time comparison makes timing independent of match
  length. The length pre-check is safe because length isn't secret.
- **Epoch-ms `exp` vs RFC 7519 seconds**: ms keeps the whole exercise on one clock
  (`Date.now()`). The README flags it as "JWT-shaped, not JWT" — interoperability with
  real JWT tooling would require seconds and would be the first change.
- **`>= exp` is expired at the boundary**: chosen and tested explicitly; boundary
  ambiguity is what interviewers poke at.
- **The verifier ignores the header's `alg`**: the algorithm is fixed server-side.
  Honoring an attacker-controlled `alg` is the root of the classic `none`/RS256→HS256
  confusion attacks in JWT libraries.
- **401 vs 403 split**: 401 + `WWW-Authenticate` means "authenticate (again)"; 403
  means "authenticated but not allowed" — role failures must not invite a retry with
  the same credentials.

## Complexity

- Sign/verify: O(token length) — one HMAC pass plus JSON parse/serialize.
- Per-request middleware overhead: one WeakMap get/set — O(1).

## What interviewers probe next

- *"Why can a 401 body safely say `expired` vs `bad-signature`?"* — `expired` is only
  reported after signature verification, so it reveals nothing an attacker doesn't
  already know from holding a legitimately-issued token. Reporting parse-level detail
  *before* signature checking would be an information leak.
- *"How would you rotate secrets?"* — Accept an array of secrets on verify (current +
  previous), sign with the newest; or embed a key id in the header and look up the
  key. The discriminated-union verifier extends cleanly.
- *"What does this NOT protect against?"* — Replay within the TTL and theft of the
  bearer token itself; mitigations are short TTLs, token binding, `jti` + revocation
  lists — all deliberately out of scope for a stateless design.
- *"Why not compare the base64url strings instead of decoded Buffers?"* — base64url
  has no canonical-form guarantee on decode-lenient inputs (padding/alphabet
  variations could make distinct strings decode to identical bytes). Compare the
  bytes that were actually signed.
