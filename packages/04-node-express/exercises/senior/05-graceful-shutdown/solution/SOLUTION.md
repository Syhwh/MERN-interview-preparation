# Solution notes — Graceful Shutdown Manager

## Approach

The manager owns three pieces of state and sequences them:

1. **A shutting-down flag** that `healthHandler` reads. It flips **first**, the instant
   `shutdown()` is called, so the load balancer sees `503 draining` and stops routing
   *before* we stop accepting — closing the window where the LB sends a request into a
   server that's already refusing connections.
2. **An in-flight counter** (`manager.track`) incremented per request and decremented on
   the response's `close` event. `close` — not `finish` — is used deliberately: it fires
   for successful, client-aborted, and errored responses alike, so the counter can never
   get wedged above zero and hang the drain.
3. **A live-socket set.** Every TCP connection is tracked, and each request marks its
   socket "busy" for its duration. This is what makes `server.close()` actually
   complete: `close()` stops the listener but *waits for open connections*, and a
   `fetch`/browser keep-alive socket sitting idle would block it forever. So on shutdown
   we destroy idle sockets immediately, let busy ones finish (destroying each as its
   response ends), and if the grace cap fires we destroy whatever's left.

`shutdown()` runs once: flip health → `server.close()` + drop idle sockets → drain (a
race between "counter hit zero" and a `gracePeriodMs` timeout, whichever wins clears the
other) → if forced, cut remaining sockets → await the close → run cleanup hooks
**LIFO**, catching each so one failure can't strand the rest → resolve
`{ forced, hookErrors }`. The whole thing is memoized (`shutdownPromise ??= run()`) so a
second call returns the identical promise, and it **never calls `process.exit`** — it
returns a result and lets the caller decide, which is also what makes it testable.

## Key decisions & tradeoffs

- **Real timers, tiny durations — on purpose.** Exercises 02 and 04 fake timers; here
  that would deadlock. The drain depends on real socket IO (a slow handler finishing,
  a socket closing) to advance, and fake timers freeze exactly that IO while the clock
  is stopped. So the drain would wait for a completion event that can never fire. The
  fix isn't cleverness, it's using real timers with 10–50 ms durations.
- **`close` over `finish` for the decrement**: `finish` only fires on a fully-sent
  response; an aborted or errored request would never decrement and the server would
  never believe it had drained.
- **Destroying idle keep-alive sockets**: without it, `server.close()` is a classic
  "why won't my process exit" bug. Tracking busy-ness lets in-flight requests finish
  while idle connections are cut immediately.
- **LIFO cleanup, failures collected**: resources are torn down in reverse dependency
  order (like `defer` / a stack), and a flaky hook (a socket already closed, say) must
  not prevent the others from running — half-cleanup is worse than reported-error
  cleanup. Errors are returned, not thrown, so the caller gets the full picture.
- **Return a result instead of `process.exit`**: separates policy (when to exit) from
  mechanism (how to drain), and you can't write assertions against a process that killed
  itself mid-test.
- **`manager.track` vs the standalone `trackInFlight()`**: the manager wires its own
  tracker so `shutdown()` can read the count with **no module-level global state** (a
  rubric red flag). The exported `trackInFlight()` is the documented standalone
  primitive; in a real app you'd mount `manager.track`.

## Complexity

- Per request: O(1) counter + one `WeakSet`/`Set` touch.
- Shutdown: O(sockets) to sweep connections + O(hooks) sequential cleanup.

## What interviewers probe next

- *"Why flip health before `server.close()` and not after?"* — If you stop accepting
  first, the LB may still route a request in the gap and get a connection error the
  client sees as a 502. Health-fail first drains traffic *at the LB* before you touch
  the listener.
- *"What still hangs `server.close()`?"* — Long-lived connections: WebSockets, SSE,
  HTTP/2 sessions, or a client that keeps a request open. You need explicit teardown
  (close frames, `res.end`) plus the socket-destroy fallback the grace cap provides.
- *"SIGTERM arrives, then SIGKILL 30 s later — how do you fit?"* — Set `gracePeriodMs`
  comfortably under the orchestrator's `terminationGracePeriodSeconds` so your forced
  path runs *before* SIGKILL, and cleanup hooks actually get to flush.
- *"Requests that arrive on an already-open keep-alive socket during drain?"* — They
  still hit `manager.track` and count as in-flight; a stricter policy rejects them with
  503 by short-circuiting once `isShuttingDown` — a one-line addition, and a real
  design decision about connection reuse during drain.
