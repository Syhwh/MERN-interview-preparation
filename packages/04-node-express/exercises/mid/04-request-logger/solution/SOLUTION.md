# Solution notes — Request Logger & Request Id

## Approach

Two middleware factories, each closing over its dependency:

- `requestLogger(logger)` records the start time, registers a `res.on('finish', …)`
  listener, and calls `next()` immediately. The listener fires when the response is
  fully flushed, which is the only moment `res.statusCode` and the total duration are
  final. The duration is measured with `process.hrtime.bigint()` — a monotonic clock —
  and converted to fractional milliseconds.
- `requestId()` reads an inbound `X-Request-Id`, reuses it only if it's id-shaped
  (≤128 chars of `[A-Za-z0-9._-]` — length cap + charset allowlist, since the value is
  attacker-controlled and gets reflected into a response header and log lines),
  otherwise mints a `randomUUID()`. It stores the id on `req.requestId` (typed via a
  `declare global` augmentation of `Express.Request`) and echoes it on the response
  header.

`createApp` mounts `requestId` first so the id exists for every downstream handler and
for the log line, then `requestLogger`, then routes.

## Key decisions & tradeoffs

- **Log on `finish`, not at entry.** The status code is 200 by default and only becomes
  the real value once a handler sets it; the duration isn't known until the response
  ends. Registering the log on the `finish` event is the whole point — the `/teapot`
  (418) test fails any implementation that logs before the handler runs.
- **Monotonic clock for duration.** `process.hrtime.bigint()` (or `performance.now()`)
  can't go backwards. `Date.now()` can jump on NTP correction, occasionally producing a
  negative or wildly wrong duration — exactly the bug you don't want in latency metrics.
- **Injected logger behind an interface.** `Logger` is a one-method contract, so a test
  passes an array-push spy, production passes a JSON/transport logger, and nothing in
  the middleware changes. No `console.log`, no module-global sink.
- **Validate the inbound id.** A caller can send a blank `X-Request-Id`; trusting it
  verbatim would produce an empty correlation id. The middleware treats blank/whitespace
  as absent and regenerates, so the header a client gets back is always usable.
- **`declare global` for `req.requestId`.** Augmenting `Express.Request` keeps the
  attachment fully typed (`string | undefined`) instead of casting to `any` at the seam.

## Complexity

Every middleware is O(1) per request. The `finish` listener adds one event handler per
request, which Node cleans up when the response object is collected — no leaked timers,
so no open-handle warnings.

## What interviewers probe next

- *"Why `finish` and not `close`?"* — `finish` fires when the response is successfully
  flushed; `close` can fire on an aborted connection. For latency/status metrics you
  usually want `finish` (and may additionally watch `close` to count aborted requests).
- *"`hrtime` vs `performance.now` vs `Date.now`?"* — The first two are monotonic and
  suitable for durations; `Date.now` is wall-clock and can jump. `performance.now()` is
  the portable choice; `hrtime.bigint()` is Node-native with nanosecond resolution.
- *"How would you propagate the id to logs inside the handler?"* — Put it on `req` (done
  here) or, for deep call stacks, use `AsyncLocalStorage` so any code in the request can
  read the current id without threading it through every function.
- *"What else belongs on the log line?"* — `requestId` for correlation, response size,
  user/tenant id, and the route pattern (`/items/:id`) rather than the concrete path, so
  metrics group correctly.
