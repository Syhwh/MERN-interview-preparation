# 07 — Server Lifecycle Basics

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: node:http, http.Server, node:net sockets, listen/close, ephemeral ports, signal handlers

**Feeds**: `senior/05-graceful-shutdown` — senior composes these four primitives into a
SIGTERM drain: flip health to 503, track in-flight requests, destroy idle keep-alive
sockets, then close. Here you just learn each primitive in isolation.

## Statement

Before you can shut a server down gracefully, you have to be fluent in the mechanics of
a plain `http.Server`: how to start one and know the port it actually bound, how to stop
one and know when it has truly stopped, how to see the sockets it is holding open, and
how to hook a process signal without leaking a listener.

This exercise is four small, usage-level wrappers over `node:http` and `node:net` — no
Express, no draining logic, just the raw lifecycle primitives:

```ts
startServer(app: RequestListener, port?: number): Promise<{ server; port; url }>
closeServer(server: Server): Promise<void>
trackConnections(server: Server): { count(): number; destroyAll(): void }
onceSignal(signal, handler, emitter?): () => void
```

Reach for the platform — `server.listen`, `server.address()`, `server.close`, the
`'connection'`/`'close'` events, `emitter.once` — rather than reimplementing any of it.

## Requirements

1. **`startServer(app, port = 0)`** — create `http.createServer(app)`, call `.listen(port)`,
   and resolve **once the server is actually listening** with `{ server, port, url }`.
   - `port` defaults to `0` → the OS assigns an ephemeral port. Read the **real** bound
     port from `server.address()` (it is `0` before `'listening'`, concrete after).
   - `url` is `http://127.0.0.1:<boundPort>`.
   - A bind failure (`'error'` before `'listening'`, e.g. port in use) **rejects** the
     promise.
2. **`closeServer(server)`** — promisified `server.close()`. Resolve once the server has
   stopped listening **and** all existing connections have finished.
   - `server.close()` invokes its callback with an error if the server was **not
     listening** — surface that as a **rejection** (`ERR_SERVER_NOT_RUNNING`).
3. **`trackConnections(server)`** — attach `'connection'`/`'close'` listeners and return
   `{ count(): number; destroyAll(): void }`.
   - `count()` rises by one per new connection and falls by one when that socket closes —
     so it reflects sockets currently held open (idle keep-alive sockets included).
   - `destroyAll()` force-closes every currently-tracked socket.
   - Use each socket's own `'close'` event to decrement — it fires for graceful ends,
     resets, and `destroy()` alike, so the count can never get stuck above zero.
4. **`onceSignal(signal, handler, emitter = process)`** — register a **one-shot** handler
   and return a function that **un-registers** it.
   - The handler fires at most once (`emitter.once`).
   - The returned unregister removes the handler; it is idempotent — safe to call whether
     or not the signal ever arrived.
   - `emitter` defaults to `process`; tests pass a stub `EventEmitter` and drive it with
     `emitter.emit(signal)` — **never** send a real signal.

## Edge cases you must handle

- `port = 0` → resolved `port` is the concrete OS-assigned port, and `address().port`
  agrees with it
- Two `startServer()` calls get two distinct ephemeral ports
- `closeServer` resolves only **after** an in-flight request finishes (not the instant
  it is called)
- `closeServer` on a server that is not listening → **rejects**
- Connection count rises on an open socket and returns to zero when it closes
- Multiple concurrent connections counted independently; `destroyAll()` drains to zero
- `onceSignal` fires exactly once even if the signal is emitted repeatedly
- `unregister()` before the signal → handler never fires, no listener left behind;
  `unregister()` after it fired → harmless no-op

## Constraints

- Node built-ins only (`node:http`, `node:net`, `node:events`) — no Express, no npm deps.
- No `process.exit`, no real signals (`SIGKILL`/`SIGTERM`) in tests — drive `onceSignal`
  through a stub `EventEmitter`.
- Usage-level: wrap the built-in events/callbacks in promises; do not hand-roll socket
  bookkeeping beyond a `Set`.
- Every server and socket a test opens must be closed/destroyed in `afterEach` — no
  leaked handles.

## Example

```ts
const { server, port, url } = await startServer(app) // port 0 → e.g. 51234
url // 'http://127.0.0.1:51234'

const conns = trackConnections(server)
conns.count() // 0 → 1 when a client connects → 0 when it disconnects
conns.destroyAll() // cut every open socket

const off = onceSignal('SIGTERM', () => console.log('bye'), process)
off() // unregister before the signal ever arrives

await closeServer(server) // resolves once listening has stopped and sockets drained
```

## Run

- `pnpm vitest run packages/04-node-express/exercises/mid/07-server-lifecycle` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/04-node-express/exercises/mid/07-server-lifecycle` verifies the reference.
