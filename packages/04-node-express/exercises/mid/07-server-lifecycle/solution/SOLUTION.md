# Solution notes — Server Lifecycle Basics

## Approach

Each function promisifies or wraps one piece of the `http.Server` lifecycle:

- `startServer` → `createServer(app).listen(port, cb)`, resolving in the `'listening'`
  callback. The trick is the port: `.listen(0)` binds an ephemeral port, but you only
  learn which one by calling `server.address()` **after** it is listening. Reject on an
  `'error'` that arrives before `'listening'` (a bind failure), then detach that listener.
- `closeServer` → `server.close(cb)`; the callback receives an error when the server was
  not open, so a simple `if (err) reject else resolve` gives the right semantics for free.
- `trackConnections` → a `Set<Socket>` fed by the server's `'connection'` event and each
  socket's own `'close'` event. `count()` is `set.size`; `destroyAll()` walks the set.
- `onceSignal` → `emitter.once(signal, handler)` and return `() =>
  emitter.removeListener(signal, handler)`. The default emitter is `process`; injecting
  a stub `EventEmitter` is what makes it testable without an OS signal.

## Key decisions & tradeoffs

- **Resolve on `'listening'`, not on the next tick.** `listen()` is async — the socket
  is not bound synchronously. Resolving in its callback (or the `'listening'` event) is
  the only correct signal that the port is live and `address()` is populated.
- **Read the port from `address()`, never trust the argument.** With `port = 0` the
  argument tells you nothing; with a fixed port it is redundant. `address()` is the one
  source of truth, and it is `null`/zero until the server is listening — hence the
  ordering.
- **Reject on the pre-listening `'error'`, then remove the listener.** A bind error and
  the `'listening'` event are mutually exclusive at startup, so a one-shot `'error'`
  handler is enough. Detaching it on success means a *later* runtime error propagates
  normally instead of hitting an already-settled promise and vanishing.
- **Decrement on the socket's `'close'`, not the server's.** `'close'` on the socket
  fires for every terminal state — clean FIN, RST, or an explicit `destroy()` — so the
  count self-heals. Listening for `'end'` or response `'finish'` instead would miss
  aborted or reset sockets and leave the count stuck above zero (exactly the bug that
  makes a naive `server.close()` hang forever).
- **`destroyAll()` is deliberately blunt.** It cuts *every* tracked socket, idle or
  busy. The senior exercise refines this — destroy only idle keep-alive sockets, let
  in-flight requests drain first — but that distinction is out of scope here; this
  primitive just gives senior the hammer.
- **Inject the emitter for `onceSignal`.** Defaulting to `process` keeps the call site
  clean in production (`onceSignal('SIGTERM', shutdown)`), while the optional third
  argument lets a test fire the "signal" via a plain `EventEmitter` — no real signal, no
  global `process` listener leaking across tests.

## Complexity

- `startServer` / `closeServer`: O(1) plus the kernel's bind/close — a single awaited
  callback each.
- `trackConnections`: O(1) per `'connection'`/`'close'` event; `count()` is O(1)
  (`Set.size`); `destroyAll()` is O(open sockets). Memory is bounded by live connections.
- `onceSignal`: O(1) register and unregister.

## What interviewers probe next

- *"Why resolve in the `listening` callback instead of right after `.listen()` returns?"*
  — `listen()` returns synchronously but the bind is async; `address()` is `null` and no
  connection would be accepted yet. The callback is the first moment the port is real.
- *"You called `server.close()` and the process still won't exit — why?"* — `close()`
  stops accepting new connections but waits for existing ones to end. A browser (or
  undici's fetch pool) holding a keep-alive socket open never closes it, so `close()`'s
  callback never fires. That is the whole reason `trackConnections` + `destroyAll()`
  exist, and why `senior/05` destroys idle keep-alive sockets before closing.
- *"Difference between the server's `'close'` event and a socket's `'close'`?"* — The
  server event fires once, when the listener has shut down and all connections ended. The
  socket event fires per connection. `trackConnections` needs the per-socket one to keep
  the count accurate.
- *"Why inject the emitter rather than always using `process`?"* — Testability and
  isolation: real signals are process-global, asynchronous, and can kill the test runner.
  A stub `EventEmitter` makes the handler fire synchronously and deterministically, and
  guarantees nothing lingers on `process` between tests.
