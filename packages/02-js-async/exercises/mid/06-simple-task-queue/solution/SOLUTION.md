# Solution notes — TaskQueue (concurrency 1)

## Approach

An array `#queue` of `{ task, resolve, reject }` entries and a single `#running` flag.
`add` pushes an entry and kicks `#drain`. `#drain` is a self-guarding async loop: if one
is already running it returns immediately, otherwise it pulls tasks FIFO and `await`s each
before the next. Each task's own `resolve`/`reject` is settled inside a `try/catch`, so a
failure never breaks the loop — it settles only that caller's promise.

`onIdle` resolves immediately when already drained, otherwise parks a resolver that the
drain loop flushes when the queue empties.

## Key decisions & tradeoffs

- **Per-task `resolve`/`reject` captured at `add` time** decouples a task's outcome from
  the loop's control flow — the loop's `try/catch` swallows the rejection *for the loop*
  while still rejecting the caller's promise. Nothing is actually swallowed.
- **Single `#drain` guarded by `#running`** avoids spawning a second loop when `add` is
  called mid-run; the existing loop simply picks up the newly queued task.
- **`size` = queued + running** so the count reflects "work not yet finished", which is
  what callers watch when deciding whether to enqueue more.
- **Snapshot idle resolvers before firing** so an `onIdle()` called from within a resolver
  parks against the *next* drain rather than being lost or double-fired.
- **Private fields (`#`)** keep the queue array and running flag inaccessible — no external
  mutation of internal state (the rubric's "instance state, not globals" signal).

## Complexity

- `add`: O(1) enqueue. `#drain`: O(n) over queued tasks. `size`/`onIdle`: O(1).
- `Array.shift` is O(n); for very high throughput a ring buffer or head index avoids it.

## What interviewers probe next

- *"Generalize to concurrency N?"* — Track an `active` counter and start up to N tasks;
  each completion starts the next (the limiter exercise).
- *"Why not `#queue.shift()` performance?"* — Fine at interview scale; note the O(n) shift
  and offer a head-index ring buffer if pressed on hot paths.
- *"What if a task never settles?"* — The queue stalls behind it; a per-task timeout
  (`withTimeout`) is the guard.
