# Solution notes — Error Handling

## Approach

Three composable pieces, wired in a fixed order:

1. **`HttpError`** — an `Error` subclass carrying `statusCode`. It's the "expected
   error" channel: routes throw it to signal a specific HTTP outcome.
2. **`asyncHandler`** — `(req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)`.
   It normalizes a possibly-async handler into one that always routes a rejection to
   `next`, never leaving a floating promise.
3. **`errorHandler`** — the single 4-arg middleware. It branches on the error's *type*:
   an `HttpError` is trusted (its status and message go to the client); anything else is
   an unexpected failure and collapses to a generic 500.

`createApp` mounts routes, then `notFoundHandler`, then `errorHandler` — the order
Express requires for the catch-all and funnel to work.

## Key decisions & tradeoffs

- **Sanitize unknown errors.** The `/boom` route throws an `Error` whose message names a
  "secret credential". The handler responds `'Internal Server Error'` and nothing else,
  because an arbitrary thrown error may contain stack frames, SQL, or secrets. Only
  errors we *designed* (`HttpError`) are trusted to be client-safe.
- **`res.headersSent` guard.** If a handler already flushed part of the response before
  failing, we can't set a new status/body — attempting to would throw
  "Cannot set headers after they are sent". We delegate to `next(err)` so Express's
  default finalizer closes the socket.
- **`asyncHandler` even on Express 5.** Express 5 forwards native rejections, so the
  wrapper is technically redundant here. It's kept because it (a) documents intent, (b)
  is portable to Express 4, and (c) makes the "rejection → next" path explicit rather
  than framework-magic. The `Promise.resolve(...).catch(next)` shape forwards failures
  without touching the success path, so `next` is never called twice.
- **404 as a normal middleware, not an error.** An unmatched route isn't an exception —
  it's just "no route matched", so a terminal `app.use` handler answers it directly.
  Errors are reserved for actual thrown failures.

## Complexity

All handlers are O(1). The design cost is conceptual, not computational: one funnel
instead of N scattered `try/catch` blocks.

## What interviewers probe next

- *"Why not surface the real message on a 500?"* — It can contain secrets, internal
  hostnames, or stack traces. Log the full error server-side (with a correlation id) and
  return an opaque message plus that id to the client.
- *"What makes Express treat a middleware as an error handler?"* — Its arity: exactly
  four declared parameters `(err, req, res, next)`. Drop one and Express treats it as a
  normal handler and never passes it the error.
- *"Express 4 vs 5 async behavior?"* — In Express 4 a rejected async handler is an
  unhandled rejection unless you wrap it (`asyncHandler`) or call `next(err)` yourself.
  Express 5 forwards it for you; the wrapper works on both.
- *"How would you attach a `cause` or an error code?"* — Extend `HttpError` with an
  optional `code`/`cause`; the handler can include a machine-readable `code` in the
  envelope while still hiding the underlying message.
