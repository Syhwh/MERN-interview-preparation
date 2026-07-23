# 06 — Typed Event Emitter

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: generic classes, mapped event types, tuple types, variance at storage boundaries, promise/timer cleanup

## Statement

Your app's homegrown event bus is stringly-typed: `emit('login', user)` compiles
even when the listener expected `(user, at)`. You are replacing it with a
`TypedEmitter` whose **event map is the contract**: each event name maps to the
tuple of arguments its listeners receive.

```ts
type Events = {
  login: [user: User, at: Date]
  logout: []
}

const emitter = new TypedEmitter<Events>()
emitter.on('login', (user, at) => { /* user: User, at: Date — inferred */ })
emitter.emit('login', user, new Date()) // ✓
emitter.emit('login', user)             // ✗ compile error
```

Implement `class TypedEmitter<Events extends Record<string, unknown[]>>` with the
listener semantics a senior JS emitter gets right (snapshots, once-before-invoke,
idempotent unsubscribe) **plus** a typed, self-cleaning `waitFor`.

## Requirements

1. `on<K extends keyof Events>(event: K, fn: (...args: Events[K]) => void): () => void`
   — registers a listener, returns an **unsubscribe thunk** that removes exactly
   that registration and is safe to call multiple times.
2. `once(event, fn): () => void` — same signature; the listener runs at most once
   and is **removed before it is invoked** (a re-`emit` from inside the handler
   must not re-trigger it).
3. `off(event, fn): void` — removes **every** registration of `fn` for that event.
4. `emit<K>(event: K, ...args: Events[K]): boolean` — invokes listeners in
   registration order with the payload; returns whether any listener was
   registered at emit time. Listeners are **snapshotted**: additions/removals
   during an emit take effect only for later emits.
5. `listenerCount(event): number` — currently registered listeners (once included
   until fired).
6. The same function may be registered multiple times and runs once per
   registration; each `on` returns its own unsubscribe.
7. `waitFor<K>(event: K, options?: { timeoutMs?: number; filter?: (...args: Events[K]) => boolean }): Promise<Events[K]>`
   — resolves with the **args tuple** of the first matching emission.
   - `filter`: non-matching emissions are skipped (keeps waiting);
   - `timeoutMs`: rejects with a `TimeoutError` (exported `Error` subclass) if
     nothing matched in time;
   - the internal listener (and any timer) is **cleaned up on both paths** —
     resolution and timeout must leave `listenerCount` as it was.
8. Type-level bar (enforced by `test/typed-event-emitter.test-d.ts`): listener
   parameter types are inferred from the map; `emit` rejects wrong arity, wrong
   payload types, and unknown event names; empty-tuple events need no args;
   `waitFor` resolves to the tuple type.

## Edge cases you must handle

- Emitting an event with zero listeners → `false`, no crash
- Unsubscribe thunk called twice — must not remove a *different* registration of the same fn
- A listener registered during an emit is not called by that emit
- A listener removed during an emit is still called by that emit (snapshot)
- `once` handler that synchronously re-emits its own event → runs exactly once
- `emit` returns `true` even when all listeners were `once` (they existed at emit time)
- `waitFor` timeout fires → rejection with `TimeoutError`, listener count back to zero
- `waitFor` resolves → timer cancelled, listener count back to zero
- `waitFor` with a filter keeps listening across non-matching emissions

## Constraints

- No external libraries; no Node `EventEmitter` under the hood.
- Strict TS: no `any`, no `@ts-ignore`. If erasing tuple types for internal
  storage requires a cast, confine it to **one** documented boundary.
- Timer tests use fake timers — never wait in real time.

## Example

```ts
const emitter = new TypedEmitter<{ tick: [n: number] }>()
const off = emitter.on('tick', (n) => console.log('got', n))
emitter.emit('tick', 1) // logs "got 1", returns true
off()
emitter.emit('tick', 2) // returns false

const [n] = await emitter.waitFor('tick', { timeoutMs: 1000, filter: (n) => n > 2 })
```

## What a senior answer looks like

- The event map does the typing: public methods are generic in `K extends keyof Events`
  and never repeat payload shapes; listener params infer from `Events[K]`
- Internal storage erases per-event tuples behind **one** typed accessor with a
  single justified cast — no `any` leaking into the public surface
- Registration entries are identity objects, so unsubscribe is idempotent by
  construction (`indexOf`/`splice` on the entry, not the fn)
- `emit` iterates a snapshot copy; `once` deletes from the live list *before*
  invoking — reentrancy falls out correctly instead of being special-cased
- `waitFor` wires resolve/timeout so **both** paths unsubscribe and clear the
  timer — no leaked listeners, no timers firing after resolution
- Rejects with a dedicated `TimeoutError` subclass (instanceof-checkable), not a
  generic `Error`

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/06-typed-event-emitter` — your
  implementation (`test/typed-event-emitter.test.ts` runs the behavioral suite;
  `test/typed-event-emitter.test-d.ts` typechecks the inference contract).
- Tests import from `#ex/06-typed-event-emitter` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/06-typed-event-emitter`
  verifies the reference.
