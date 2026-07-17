# Solution notes — Typed Event Emitter

## Approach

Two problems in one exercise: a **variance problem** (how do you store listeners
whose parameter types differ per event key?) and a **semantics problem** (the
snapshot/once/cleanup behavior every emitter interview probes).

**Typing.** The public surface is fully generic: every method takes
`K extends keyof Events` and speaks `(...args: Events[K]) => void`. Internally a
`Map` value cannot depend on its key's type, so the buckets erase the tuple to
`Entry<never[]>[]` — `never[]` because *every* listener type is assignable to
`(...args: never[]) => void` (parameter contravariance), which means insertion is
cast-free. The one cast in the file lives in `#bucket`, which restores
`Entry<Events[K]>[]`, and it is safe by construction: only listeners registered
under `event` are ever stored in that bucket. Nothing `any`-typed exists anywhere.

**Semantics.** Registrations are **entry objects** (`{ fn, once }`), not raw
functions:

- The unsubscribe thunk closes over its own entry and removes it by identity
  (`indexOf`/`splice`). Idempotence and duplicate-registration safety fall out —
  a second call finds nothing; another registration of the same `fn` is a
  different entry.
- `emit` copies the bucket (`[...bucket]`) and iterates the snapshot, so
  mutations by handlers only affect later emits. `once` entries are removed from
  the *live* bucket **before** invocation, so a synchronous re-emit inside the
  handler cannot re-trigger them.
- `off` scans backwards removing every entry with a matching `fn` — backwards so
  splicing doesn't skip elements.

**`waitFor`** composes the public API rather than poking at buckets: it registers
via `this.on`, and funnels both exits through one `settle()` (unsubscribe + clear
timer). Filter misses simply `return` — the listener stays armed. The
timeout path rejects with a dedicated `TimeoutError` subclass so callers can
`instanceof`-discriminate flow-control timeouts from real failures.

## Key decisions & tradeoffs

- **Array of entries vs `Set<fn>`/`Map<fn, meta>`**: a Set dedupes and silently
  merges duplicate registrations of the same function; Node's emitter honors
  duplicates and so does this one. The O(n) `indexOf` on unsubscribe is
  irrelevant at realistic listener counts.
- **`never[]` erasure vs `any`**: both compile, but `never[]` keeps the erased
  side *sound for writes* (anything can be stored, nothing can be safely called),
  which is exactly the invariant — calling requires going back through the typed
  accessor. `any` would silence mistakes in both directions.
- **Snapshot per emit** costs one array copy per emit; the alternative (index
  bookkeeping over a live array) is where reentrancy bugs live.
- **`waitFor` built on `on` + thunk** instead of internal access: cleanup
  correctness is guaranteed by the same code paths users rely on, and
  `listenerCount` observability in tests proves it.

## Complexity

- `on`/`once`/`emit` (per listener): O(1) amortized; unsubscribe/`off`: O(n) in
  listeners for that event.
- `emit` allocates one snapshot array per call — O(n), unavoidable for snapshot
  semantics without a persistent-immutable list.

## What interviewers probe next

- *"What happens when a listener throws mid-emit?"* — Here it propagates and the
  remaining snapshot listeners are skipped (once-entries already removed stay
  removed). Alternatives: try/catch-and-aggregate (`AggregateError`) or an
  `'error'` meta-event, Node-style. The key is stating the policy explicitly.
- *"Why does `waitFor` need the filter to keep the listener armed?"* — Because
  removing and re-adding between emissions would drop events emitted
  synchronously in between; the listener persists until match or timeout.
- *"How would you add `AbortSignal` support to `waitFor`?"* — Accept
  `options.signal`, reject with `signal.reason` on abort, and route it through the
  same `settle()`; check `signal.aborted` synchronously first.
- *"Could `Events[K]` be inferred more loosely, e.g. `Record<string, unknown[]>`
  with interfaces?"* — Interfaces without an index signature fail the
  `Record<string, unknown[]>` constraint; a `type` alias satisfies it. Discussing
  `extends {}` + mapped constraints or `keyof Events & string` shows depth here.
