# 14 — Event Emitter (build your own)

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: observer pattern, closures, Map/registry lifecycle, unsubscribe handles

## Statement

The publish/subscribe (observer) pattern is everywhere: DOM events, Node streams, state
stores, socket libraries. Under the hood it is a small bookkeeping problem — a map from
event name to a list of listeners, plus disciplined add/remove. Building one from scratch
is a rite of passage that surfaces exactly the details people fumble: unsubscribe handles,
`once`, duplicate registrations, and cleaning up so the registry doesn't leak.

Implement a `class EventEmitter` **from scratch** (do not use `node:events`). Event names
are strings; listeners are plain functions invoked synchronously in registration order.

```js
const bus = new EventEmitter()
const off = bus.on('message', (text) => console.log(text))
bus.emit('message', 'hello') // → true (there was a listener)
off()                        // unsubscribe
bus.emit('message', 'bye')   // → false (nobody listening)
```

## Requirements

1. `on(event, listener)` — register `listener` for `event`; return an **unsubscribe
   function** that removes exactly that registration and is **idempotent** (calling it
   again removes nothing extra).
2. `once(event, listener)` — like `on`, but the listener runs **at most once**: it is
   removed before/as it fires. Also returns an unsubscribe function that works even if
   called *before* the listener ever fires.
3. `off(event, listener)` — remove **one** registration of `listener` for `event` (a
   listener registered twice needs two removals). No-op if it was never registered.
   Return `this`.
4. `emit(event, ...args)` — call every listener for `event`, in registration order, with
   `args` (and `this` = the emitter). Return `true` if there was at least one listener,
   `false` otherwise.
5. `listenerCount(event)` — the current number of registrations for `event`.
6. `removeAllListeners(event?)` — with an `event`, drop that event's listeners; with no
   argument, drop **every** event's listeners. Return `this`.

## Edge cases you must handle

- `once` fires exactly once, then `listenerCount` drops to 0.
- A `once` listener unsubscribed (or `off`'d) **before** it fires never runs.
- `off` removes only **one** registration when the same listener is registered twice.
- The unsubscribe function is **idempotent** — a second call must not remove a surviving
  duplicate registration.
- Listeners fire in **registration order**.
- A listener added during an `emit` runs on the **next** `emit`, not the in-progress
  dispatch (listeners are snapshotted per emit, so mutating the list mid-dispatch is safe).
- A `once` listener that throws is still removed — it fires **at most once**, even on error.
- `emit` on an event with no listeners returns `false`.
- `removeAllListeners('a')` clears only `'a'`; `removeAllListeners()` clears everything.
- A `once` listener that re-emits its own event fires exactly once (no infinite loop).

## Constraints

- No external libraries, no `node:events`. Plain modern JS (ESM).
- Listener invocation is **synchronous** — no queueing to microtasks/timers.
- Two `EventEmitter` instances are fully independent (no shared/global state).
- `on`/`once`/`off` throw a `TypeError` if `listener` is not a function.

## Example

```js
const bus = new EventEmitter()
const seen = []

bus.on('tick', (n) => seen.push(`a${n}`))
bus.once('tick', (n) => seen.push(`once${n}`))

bus.emit('tick', 1) // seen: ['a1', 'once1'] → true
bus.emit('tick', 2) // seen: ['a1', 'once1', 'a2'] → true (once is gone)

bus.emit('nope')    // → false
```

## What a strong answer looks like

- Stores **registration records** (an object per `on`/`once` call), not bare functions,
  so unsubscribe closes over its own record — duplicates and idempotent unsubscribe fall
  out for free.
- Implements `once` as remove-then-invoke on the record, so `off(event, listener)` still
  finds it and a recursive re-emit can't re-fire it.
- Iterates a **copy** of the listener list per emit, so a `once` removal (or a listener
  that unsubscribes) doesn't corrupt the loop.
- Deletes the map entry when an event's list empties, so dynamic event names don't leak
  empty arrays.
- Returns `this` from `off`/`removeAllListeners` for chaining, and validates listener type.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/14-event-emitter-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/14-event-emitter-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
