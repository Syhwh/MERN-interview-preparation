# Solution notes — Node's EventEmitter (use it correctly)

## Approach

`DownloadManager extends EventEmitter`, so all the subscription machinery (`on`, `once`,
`off`/`removeListener`, `listenerCount`, the max-listeners warning) comes for free. The
domain methods just track state and `emit`:

- `begin()` → `emit('start', total)`.
- `advance()` bumps a private `#received` counter, emits `'progress'` with an integer
  percent, and on the last chunk emits `'complete'` with `{ chunks: total }`.
- `fail(err)` → `emit('error', err)`. This is the load-bearing line: Node's `emit` throws
  the error object when there is **no** `'error'` listener, so an unheard failure crashes
  loudly instead of vanishing.

`waitForComplete` bridges the event world to a promise with **`events.once`**:

```js
const [result] = await once(manager, 'complete')
return result
```

`events.once` resolves with the emitted arguments as an **array** (hence the destructure)
and — crucially — attaches its own `'error'` listener, so the promise **rejects** if the
download errors before completing. No manual `.on`/`.removeListener` bookkeeping, no leak.

## Key decisions & tradeoffs

- **Subclass vs. compose**: subclassing gives the familiar `dl.on(...)` ergonomics Node
  users expect. Composition (holding an emitter privately) hides the surface but forces
  re-exposing every method; for a public event API, subclassing wins.
- **The `'error'` convention is a feature, not a gotcha**: throwing on an unheard error is
  exactly why you *always* attach an error listener (or use `once`, which adds one). The
  solution leans on it rather than swallowing errors.
- **`setMaxListeners`**: Node warns past 10 listeners per event
  (`MaxListenersExceededWarning`) to catch leaks. When a manager legitimately fans out to
  many observers, raise the ceiling explicitly via `options.maxListeners` rather than
  muting the warning globally — it stays a useful leak signal everywhere else.
- **Integer percent**: `Math.round` keeps `'progress'` payloads clean; `#received` is
  clamped so extra `advance()` calls can't push it over 100%.

## Complexity

- Emitting is O(listeners for that event); state updates are O(1). `events.once` adds two
  listeners and removes them on settle — no timers, no open handles.

## What interviewers probe next

- *"Why does `emit('error')` throw?"* — Node's rule: an error nobody handles must not be
  silent. It throws (crashing the process by default) so the bug surfaces immediately.
- *"How does `events.once` avoid leaking?"* — It removes both the target and the `'error'`
  listener when the promise settles, whichever fires first.
- *"How would you cancel a `waitForComplete`?"* — Pass an `AbortSignal` in the options:
  `once(manager, 'complete', { signal })` rejects with an `AbortError` when aborted and
  cleans up its listeners.
- *"Async listeners and rejections?"* — A rejected promise inside an `async` listener is
  unhandled unless you opt into `captureRejections`; discuss `emitter[captureRejectionSymbol]`
  or wrapping listeners.
