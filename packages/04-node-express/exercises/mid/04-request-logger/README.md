# 04 — Request Logger & Request Id

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: middleware, the response lifecycle, dependency injection, request tracing

## Statement

Two cross-cutting middlewares every service needs: structured request logging and a
correlation id. The catch with logging is *when* — you can only record the final status
code and total duration once the response has actually finished, not when the handler
starts. Build both, with the logger injected so tests can assert on what was recorded.

Export:

```ts
interface LogEntry { method: string; path: string; statusCode: number; durationMs: number }
interface Logger { log(entry: LogEntry): void }

requestLogger(logger: Logger): RequestHandler
requestId(): RequestHandler
createApp(logger: Logger): Express
```

`createApp` never calls `app.listen`.

## Requirements

1. **`requestLogger(logger)`** — returns a middleware that, **after the response
   finishes** (the response `'finish'` event), calls `logger.log` once with:
   - `method` — the HTTP method (`'GET'`, `'POST'`, …).
   - `path` — the request path **without** the query string (`/ping`, not `/ping?x=1`).
   - `statusCode` — the response's final status code.
   - `durationMs` — elapsed time in milliseconds, a number `≥ 0`.
2. **`requestId()`** — returns a middleware that:
   - Reuses a non-empty incoming `X-Request-Id` request header if present; otherwise
     generates a fresh id.
   - Stores the id on `req` (so downstream handlers can read it).
   - Sets it on the `X-Request-Id` **response** header.
3. **`createApp(logger)`** — wires `requestId` and `requestLogger` (id first, so the
   logger and every route can see it) plus a few sample routes, including a non-2xx one.

## Edge cases you must handle

- The log entry is emitted **after** the response finishes, so `statusCode` is the real
  final code (e.g. `418`), never a mid-handler default.
- `durationMs` is a real number `≥ 0` (not `NaN`, not negative).
- `path` excludes the query string.
- A provided `X-Request-Id` is echoed back unchanged; a blank/whitespace one is ignored
  and a fresh id generated instead.
- Every request without an incoming id gets a distinct generated id.
- One entry per request — not zero, not two.

## Constraints

- The logger is **injected** — no `console.log`, no global logger. `createApp(logger)`
  and `requestLogger(logger)` receive the sink.
- Capture the final status via the response lifecycle (`res.on('finish', …)`), not by
  guessing before the handler runs.
- Don't call `app.listen`; no timers left running.

## Example

```ts
const entries: LogEntry[] = []
const app = createApp({ log: (e) => entries.push(e) })

// GET /ping
//   → 200, response header X-Request-Id: <uuid>
//   → entries: [{ method: 'GET', path: '/ping', statusCode: 200, durationMs: 0.7 }]

// GET /whoami  with header X-Request-Id: trace-1
//   → body { requestId: 'trace-1' }, response header X-Request-Id: trace-1
```

## What a strong answer looks like

- Logging hooked on `res.on('finish')` — understands the status code and duration aren't
  known until the response completes, so logging at handler entry would be wrong.
- Timing with a monotonic clock (`process.hrtime`/`performance.now`), not `Date.now`,
  because wall-clock time can jump and yield negative or skewed durations.
- The logger injected behind a tiny interface — testable, swappable (JSON logger, no-op
  in tests, transport in prod) — instead of reaching for `console`.
- Request id middleware ordered first, reusing an inbound id for cross-service tracing
  and validating it (blank → regenerate) rather than trusting the header blindly.
- One entry per request, id on both `req` and the response header — the correlation id a
  client sees is the same one the log records.

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/04-request-logger` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/04-request-logger` verifies the reference.
