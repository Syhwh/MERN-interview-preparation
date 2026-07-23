# 05 — Graceful Shutdown Manager

**Difficulty**: Staff-adjacent · **Time box**: 90 min · **Topics**: process lifecycle, http.Server internals, in-flight tracking, LIFO cleanup, drain timeouts

## Statement

When Kubernetes (or systemd, or a deploy script) sends `SIGTERM`, a well-behaved
service does **not** drop connections. It flips its health check to failing so the load
balancer stops routing, stops accepting new connections, lets in-flight requests
finish, runs its cleanup hooks, and only then exits — with a hard cap so a stuck
request can't hang the rollout forever.

Build the manager that orchestrates exactly that:

```ts
createShutdownManager(server: http.Server, options: {
  gracePeriodMs: number
  onCleanup?: Array<() => Promise<void>>
}): ShutdownManager

trackInFlight(): RequestHandler        // counts requests currently being served
healthHandler(manager: ShutdownManager): RequestHandler   // 200 ok / 503 draining
```

`shutdown()` runs the whole sequence and is **idempotent** — a second call returns the
same promise as the first.

## Requirements

1. **Health flips first.** `healthHandler(manager)` returns `200 { status: 'ok' }`
   normally and, the instant `shutdown()` starts, `503 { status: 'draining' }` — so the
   load balancer removes the pod before connections are cut.
2. **Stop accepting new connections.** `shutdown()` calls `server.close()`, so a *new*
   TCP connection made after shutdown begins is refused (`connect ECONNREFUSED` /
   fetch rejects).
3. **Drain in-flight requests.** A slow request that was **already being served** when
   shutdown began must complete successfully. `trackInFlight()` maintains the live
   request count; `shutdown()` waits for it to reach zero.
4. **Cleanup hooks run in LIFO order.** Hooks (from `onCleanup` plus any added via
   `manager.onCleanup(fn)`) run in **reverse registration order** — like `defer` — each
   `await`ed in sequence. A hook that rejects is caught, collected, and does **not**
   stop the remaining hooks; `shutdown()` resolves with `{ hookErrors: Error[] }`.
5. **Grace cap.** If in-flight requests don't drain within `gracePeriodMs`, stop waiting
   and proceed anyway; the result reports `{ forced: true }`. A clean drain reports
   `{ forced: false }`.
6. **Idempotent.** Calling `shutdown()` twice returns the identical promise; the
   sequence runs once.
7. **No leaks.** After `shutdown()` resolves the process has no dangling timers,
   sockets, or `keep-alive` connections holding the event loop open — the test suite
   must exit on its own.

The result: `{ forced: boolean; hookErrors: Error[] }`.

## Edge cases you must handle

- `shutdown()` called twice → one sequence, same promise both times
- A request in flight at shutdown time finishes with a 2xx during the drain
- A brand-new connection after shutdown starts is refused
- Health endpoint returns 503 `draining` immediately once shutdown begins
- Multiple cleanup hooks run strictly last-registered-first
- A rejecting hook doesn't abort the others; its error lands in `hookErrors`
- In-flight work that exceeds `gracePeriodMs` → `forced: true`, resolve anyway
- Zero in-flight requests → drains immediately, `forced: false`

## Constraints

- A **real** `http.Server` on port 0 in tests, driven with `fetch`/supertest.
- **Use real timers with tiny durations** (10–50 ms) here, not fake timers — mixing
  fake timers with real sockets deadlocks the drain (the socket IO that would let a
  request finish never runs while the clock is frozen). This is the deliberate opposite
  of exercises 02/04, and the code documents why.
- `server.close()` for new-connection rejection; keep-alive sockets must be handled so
  the drain can actually reach zero and the process can exit.
- No `process.exit()` inside the manager — it returns a result; the caller decides when
  to exit. (Testability: you can't assert on a process that killed itself.)

## Example

```ts
const server = http.createServer(app).listen(0)
const manager = createShutdownManager(server, {
  gracePeriodMs: 5000,
  onCleanup: [() => db.close(), () => cache.disconnect()],
})
process.on('SIGTERM', () => manager.shutdown())

// health: 200 {ok} → (SIGTERM) → 503 {draining}
// in-flight request keeps going; new connections refused; then db/cache closed
// (cache first — LIFO); shutdown() resolves { forced: false, hookErrors: [] }
```

## Run

- `pnpm vitest run packages/04-node-express/exercises/senior/05-graceful-shutdown` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/senior/05-graceful-shutdown` verifies the reference.
