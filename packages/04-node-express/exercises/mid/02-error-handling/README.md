# 02 — Error Handling (the error funnel)

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: Express 5 error handling, custom Error subclasses, async wrappers, sanitized failures

## Statement

Every route in a real service can fail — with an expected error (bad input, missing
resource) or an unexpected one (a bug, a downstream outage). Both must end up as a
consistent JSON response, and the unexpected one must **not** leak its internal message
or stack to the client. Build the error funnel that makes that true.

Export the pieces:

```ts
class HttpError extends Error { statusCode: number; constructor(statusCode, message) }
asyncHandler(fn): RequestHandler          // wraps an async handler; forwards rejections
const notFoundHandler: RequestHandler     // 404 catch-all
const errorHandler: ErrorRequestHandler   // central 4-arg handler
createApp(): Express                       // wires sample routes + the two handlers
```

The response envelope is `{ error: { message, status } }` for every failure.

## Requirements

1. **`HttpError`** — an `Error` subclass with a `statusCode` and a `message`. Throwing
   one from any route (sync or async) results in a response with that status.
2. **`asyncHandler(fn)`** — takes an `async` handler and returns an ordinary Express
   handler that forwards a rejected promise to `next` (so it reaches the error handler)
   and passes a resolving handler through untouched.
3. **`errorHandler`** — the central 4-argument error middleware:
   - `HttpError` → its `statusCode` and its `message`.
   - Any other error → **500** with a **generic** message (`'Internal Server Error'`).
     The original error's message/stack must never appear in the response.
   - If the response headers were already sent, delegate to `next(err)` instead of
     trying to rewrite the response.
4. **`notFoundHandler`** — a terminal middleware that answers unmatched routes with a
   JSON **404** (never Express's default HTML error page).
5. **`createApp()`** — wires sample routes, including at least one **sync-throw** route
   and one **async-throw** route, then mounts `notFoundHandler` and `errorHandler` last.

## Edge cases you must handle

- A synchronously thrown `HttpError` → mapped status + message
- An asynchronously thrown `HttpError` (a rejected promise) → mapped status + message
- An unknown/unexpected error → 500 with a generic message; internal detail not leaked
- An unmatched route → 404 JSON envelope
- `asyncHandler` forwards a rejection AND passes a successful handler through

## Constraints

- No per-route `try/catch` — errors funnel through the single error handler.
- The error handler must have the 4-argument signature Express recognizes
  (`(err, req, res, next)`), mounted **after** the routes and the 404 catch-all.
- Order matters: routes → `notFoundHandler` → `errorHandler`.
- Don't call `app.listen`.

> Note: Express 5 forwards a rejected async handler to the error handler natively, so
> `asyncHandler` is not strictly required there. Implement it anyway — it's the portable
> pattern (works on Express 4 too) and makes the forwarding intent explicit.

## Example

```ts
const app = createApp()

// GET /health       → 200 { status: 'ok' }
// GET /bad-request  → 400 { error: { message: 'Bad request from a sync route', status: 400 } }
// GET /missing      → 404 { error: { message: 'Resource not found', status: 404 } }
// GET /boom         → 500 { error: { message: 'Internal Server Error', status: 500 } }
// GET /anything-else→ 404 { error: { message: 'Not Found', status: 404 } }
```

## What a strong answer looks like

- One error funnel: routes stay `try/catch`-free and throw freely; a single 4-arg
  handler renders every failure.
- Expected vs unexpected errors handled differently — typed `HttpError` is trusted and
  surfaced; anything else is sanitized to a generic 500 (no message/stack leak).
- The `res.headersSent` guard: knows you can't rewrite a response mid-flight and defers
  to Express instead of throwing "headers already sent".
- `asyncHandler` built on `Promise.resolve(fn(...)).catch(next)` — forwards rejections
  without ever double-calling `next` on success.
- Middleware ordering understood: the 404 catch-all sits after all routes, the error
  handler dead last.

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/02-error-handling` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/02-error-handling` verifies the reference.
