# 06 — Event Emitter

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: observer pattern, reentrancy, snapshot semantics, Map/registry lifecycle, error conventions

## Statement

Every long-lived system you have worked on has an event bus at its core, and every
subtle production bug in one traces back to the same questions: what happens when a
listener mutates the listener list *while an emit is in flight*? When a `once` listener
re-emits its own event? When nobody is listening for `'error'`? Node answered these
decades ago; most hand-rolled emitters get at least one wrong.

Implement a class `Emitter` with Node-like semantics, defined precisely below. Events
are keyed by **string or symbol**. Listeners are invoked synchronously, in registration
order, with the emitter as `this`.

```js
const bus = new Emitter()
const off = bus.on('job:done', (id, status) => { ... })
bus.once('ready', init)
bus.emit('job:done', 42, 'ok') // → true (there were listeners)
off()                          // unsubscribe
```

## Requirements

1. `on(event, listener)` — register; returns an **unsubscribe function** that removes
   exactly that registration and is idempotent (calling it twice removes nothing extra).
2. `once(event, listener)` — like `on`, but the listener is **deregistered before it is
   invoked**, so a `once` listener that recursively emits the same event cannot re-fire
   itself. Also returns an unsubscribe function.
3. `off(event, listener)` — removes **one** registration of `listener` (the most
   recently added match). The same listener registered twice needs two removals.
   Matching works for `once` registrations by the original listener. Returns `this`.
4. `emit(event, ...args)` — invokes each listener with `args` (and `this` = the
   emitter); returns `true` if there was at least one listener, `false` otherwise.
5. **Snapshot semantics** (the heart of the exercise): the set of listeners that will
   run is fixed **at the moment `emit` starts**.
   - A listener registered *during* the emit is not called in the current emit (it will
     be in the next one).
   - A listener removed *during* the emit (itself or a later one) **still runs** in the
     current emit if it was in the snapshot — removal only affects future emits.
   - One carve-out: a `once` registration runs **at most once, ever** — if it was
     already consumed (e.g. by a nested emit) or manually removed mid-emit, it is
     skipped even though it was in the snapshot.
6. **`'error'` convention**: `emit('error', err)` with **zero** listeners **throws**
   `err` (or a fresh `Error` if no argument was given). With listeners, it behaves like
   any other event.
7. **Listener exceptions**: an exception thrown by a listener propagates to the `emit`
   caller and **stops the remaining snapshotted listeners** (Node-like). State stays
   consistent: a `once` listener that throws is still deregistered.
8. `listenerCount(event)` — current number of registrations for `event`.
9. `removeAllListeners(event?)` — with an event, drop its listeners; with no argument,
   drop everything. Returns `this`.
10. `eventNames()` — array of event keys (strings and symbols) that **currently** have
    at least one listener. When the last listener of an event is removed — by
    unsubscribe, `off`, or `once` firing — the internal entry is deleted: the key must
    disappear from `eventNames()` (no empty-array leaks).
11. `on`/`once`/`off` throw a `TypeError` when `listener` is not a function.

## Edge cases you must handle

- Same listener registered twice → invoked twice per emit; `off` removes only one
- Unsubscribe function called twice → second call is a no-op (must not remove a
  surviving duplicate registration)
- Listener subscribing another listener mid-emit → new one not called this emit
- Listener unsubscribing **itself** mid-emit → still finishes, gone next emit
- Listener unsubscribing a **later** listener mid-emit → later one still runs this emit
- `once` listener that emits its own event recursively → runs exactly once
- `emit('error')` with no listeners → throws; with a listener → delivered normally
- Listener throws → propagates, remaining listeners skipped, `once` cleanup holds
- `off` with a never-registered listener → no-op
- `once` + manual `off` before any emit → never fires, count drops to 0
- `emit` with no args → listeners called with zero arguments
- Symbol event keys work and are distinct from string keys
- Empty-entry cleanup: removing the last listener removes the event from `eventNames()`
- `removeAllListeners(event)` called *during* an emit does not stop the in-flight snapshot
  (already-snapshotted listeners still run) but clears the event for future emits

## Constraints

- No external libraries, no Node `events` module. Plain modern JS (ESM).
- `emit` must be O(number of snapshotted listeners); `on`/`once` O(1) amortized.
- Listener invocation is synchronous — no queueing to microtasks.
- No global state: two `Emitter` instances are fully independent.

## Example

```js
const bus = new Emitter()
const seen = []

bus.on('tick', (n) => seen.push(`a${n}`))
const offB = bus.on('tick', (n) => {
  seen.push(`b${n}`)
  offB()                        // self-removal mid-emit
  bus.on('tick', (n2) => seen.push(`c${n2}`)) // registered mid-emit
})

bus.emit('tick', 1)  // seen: ['a1', 'b1']  — c not called this emit, b still ran
bus.emit('tick', 2)  // seen: [..., 'a2', 'c2'] — b is gone, c is live
bus.emit('nope')     // → false
bus.emit('error', new Error('boom')) // throws boom (no 'error' listeners)
```

## What a senior answer looks like

- Stores **registration records** (not bare functions) so unsubscribe closes over its
  own record — duplicate listeners and idempotent unsubscribe fall out naturally
- Snapshots with `records.slice()` at emit start and iterates the copy — one line that
  answers every mid-emit mutation question
- `once` implemented as removal-then-invoke on the record, not a fragile wrapper that
  `off(event, originalListener)` can't find
- Deletes the map entry when the listener array empties — an emitter that accumulates
  empty arrays per event key is a slow leak on dynamic event names
- Knows *why* `'error'` throws (an unheard failure should be loud, not silent) and says
  "Node convention" unprompted
- States the exception policy explicitly instead of accidentally inheriting whatever
  the loop does

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/06-event-emitter` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/06-event-emitter` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
