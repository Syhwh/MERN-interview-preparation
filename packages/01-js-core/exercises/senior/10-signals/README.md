# 10 — Signals (Robust Reactivity)

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: fine-grained reactivity, dependency graphs, glitch-freedom, scheduling, dirty-flag propagation

## Statement

The basic push model of reactivity (see `mid/23-signals-basic`) works until the graph
gets interesting. In a **diamond** — `a` feeds both `b` and `c`, and an effect reads both
`b` and `c` — a naive push re-runs the effect twice on a single write to `a`, and can
briefly show it a mix of old and new values (a **glitch**). It also recomputes derivations
nobody is reading, and re-runs effects once per write instead of once per logical change.

Build the robust version: a **pull-based, glitch-free** reactive system with the same
core API plus batching, laziness, cleanup, dynamic dependencies, and untracked reads.

- `signal(initial)` — writable value: `.get()` / `.set(next)`.
- `computed(fn)` — **lazy, cached** derived value: `.get()`.
- `effect(fn)` — runs `fn` now and on change; `fn` may return a **cleanup**; returns
  `dispose()`.
- `batch(fn)` — coalesce writes so each effect runs at most once after the batch commits.
- `untracked(fn)` — read without subscribing.

### Recommended algorithm

A pull-based design with a three-state flag per derived node — `CLEAN`, `CHECK`
("a source might have changed"), `DIRTY` ("must recompute"):

1. **Write** (`signal.set`): if the value changed (`Object.is`), mark direct dependents
   `DIRTY` and their transitive dependents `CHECK`, and **schedule** affected effects.
   Do not recompute anything yet.
2. **Commit**: when the outermost `set`/`batch` finishes, **flush** scheduled effects
   exactly once each.
3. **Read** (`computed.get`): bring the node up to date lazily — if `CHECK`, verify each
   source (recomputing dirty computeds on demand); recompute only if a source's value
   actually changed; then serve the cache.

This makes the diamond run the effect once with consistent values, keeps computeds lazy,
and recomputes them only when a dependency truly changed.

## Requirements

1. **Core API** identical in shape to the basic tier: `signal`/`computed`/`effect` with
   automatic dependency tracking. `set` accepts a value or an updater `(prev) => next`.
   `Object.is`-equal writes short-circuit.
2. **`batch(fn)`**: writes inside `fn` are coalesced — each affected effect runs at most
   **once** after the batch commits. Batches may nest; the flush is at the outermost
   commit. Returns `fn`'s value.
3. **Lazy, cached `computed`**: not evaluated until its first `.get()`; caches its value;
   recomputes **only when a dependency actually changed**. Reading twice with no change
   computes once.
4. **Glitch-free diamond**: for `a` a signal, `b = computed(a)`, `c = computed(a)`, and
   `effect(() => read b and c)`, setting `a` **once** re-runs the effect **exactly once**
   with consistent values — never a stale/fresh mix.
5. **Effect cleanup**: `fn` may return a cleanup function, called **before each re-run**
   and **on dispose**, in order.
6. **Dynamic dependencies**: dependencies are recollected every run; a source no longer
   read is unsubscribed and stops triggering re-runs.
7. **`untracked(fn)`**: reads inside `fn` do not subscribe the active observer.
8. `effect` returns `dispose()`; after disposal it runs its cleanup once and never runs
   again.

## Edge cases you must handle

- **Batch coalescing**: two `set`s inside one `batch` re-run an effect once.
- **Lazy**: a `computed` is not evaluated until first `.get()`.
- **Cached**: reading a `computed` twice with no dependency change computes once.
- **No-change short-circuit through a computed**: a dep changes but the computed's own
  value does not → downstream does not recompute.
- **Glitch-free diamond**: one write → effect runs exactly once with consistent values.
- **Cleanup order**: cleanup runs before each re-run and on dispose.
- **Dynamic dep switch**: an effect that conditionally reads `b` stops re-running for `b`
  once it no longer reads it.
- **Untracked**: an effect using `untracked(() => b.get())` does not re-run when `b` changes.
- **Dispose** halts all future re-runs.
- **Nested computed** dirty propagation stays in sync (computed-of-computed-of-…).

## Constraints

- No external libraries. Plain modern JS (ESM). No frameworks.
- **Synchronous flush** — no `setTimeout`/microtask scheduling required; effects flush at
  the end of the outermost `set`/`batch`. (Reentrancy: a write inside a flush must not
  start a nested flush.)
- Computeds must be **pull-based and lazy** — never eagerly recompute on write.
- `Object.is` for all equality checks.

## Example

```js
const a = signal(1)
const b = computed(() => a.get() + 1)
const c = computed(() => a.get() + 10)

const seen = []
effect(() => seen.push([b.get(), c.get()]))
// seen === [[2, 11]]

a.set(2)
// seen === [[2, 11], [3, 12]]  — ONE re-run, both values consistent (no glitch)

batch(() => {
  a.set(3)
  a.set(4)
})
// exactly one more re-run: seen ends with [5, 14]
```

## What a senior answer looks like

- **Pull-based, three-state** propagation (`CLEAN`/`CHECK`/`DIRTY`): writes mark + schedule,
  reads verify + recompute lazily. Can articulate *why* this kills the glitch that a push
  model has.
- **`CHECK` vs `DIRTY`** distinction: `CHECK` means "verify my sources"; a source that
  recomputes to an unchanged value leaves dependents `CLEAN` — so recomputes don't cascade
  needlessly.
- **Scheduling with a Set** + a single flush loop, guarded against reentrancy, so batches
  and cascades run each effect once.
- **Dependency edges rebuilt each run** (dynamic deps) with correct unsubscription — no
  leaks, no phantom re-runs.
- **Cleanup lifecycle** handled uniformly: before re-run and on dispose, with the closed-over
  value from the run that registered it.
- Knows the tradeoffs: synchronous vs microtask flush, why computeds are lazy, and where a
  cycle (an effect writing a signal it reads) would loop.

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/10-signals` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/10-signals` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
