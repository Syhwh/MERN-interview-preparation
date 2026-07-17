# 23 — Signals (Basic Reactivity)

**Difficulty**: Mid-Senior · **Time box**: 45 min · **Topics**: reactivity, observer pattern, automatic dependency tracking, closures

## Statement

Fine-grained reactivity powers modern UI runtimes (SolidJS, Vue, Preact Signals,
Svelte 5 runes). The idea: values you can read and write, derivations that stay in
sync, and side effects that re-run when — and only when — the data they read changes.
The magic is **automatic dependency tracking**: you never declare dependencies, the
system observes which values you read and wires up the graph for you.

Build the core of such a system with three primitives:

- `signal(initial)` — a writable reactive value with `.get()` and `.set(next)`.
- `computed(fn)` — a read-only derived value with `.get()`, recomputed from its deps.
- `effect(fn)` — runs `fn` now and re-runs it when any value it read changes; returns
  a `dispose()`.

Dependency tracking is **automatic**: reading a signal or computed inside an effect or
computed registers it as a dependency for that run. The classic implementation keeps a
"current observer" reference — while an observer's function runs, every `.get()` it
touches subscribes that observer.

## Requirements

1. `signal(initial)` returns `{ get(), set(next) }`.
   - `get()` returns the current value and, if called while an effect/computed is
     running, subscribes that observer.
   - `set(next)` writes a new value. `next` may be a value **or** an updater function
     `(prev) => next` (detected via `typeof next === 'function'`). To store a function
     as the value, wrap it: `set(() => myFn)`.
2. `computed(fn)` returns `{ get() }`. Its value is derived from whatever signals/
   computeds `fn` reads; `.get()` always reflects the latest derived value.
3. `effect(fn)` runs `fn` **immediately**, then re-runs it whenever any signal/computed
   it read **during its last run** changes. It returns a `dispose()` function that stops
   all future re-runs.
4. Writing a value that is `Object.is`-equal to the current one **does not** notify
   (short-circuit — no effects re-run, no computeds recompute).
5. Subscriptions are recollected each run: an effect only re-runs for values it actually
   read this time around.

## Edge cases you must handle

- An effect runs once immediately, then re-runs on a dependency change.
- An effect is **not** re-run for a signal it never read.
- A computed reflects updated dependencies through `.get()`.
- Computed-of-computed: a computed reading another computed stays in sync.
- `dispose()` stops all future re-runs of an effect.
- `Object.is` equality short-circuits notification (including `NaN` and `+0`/`-0`).
- Multiple effects can observe the same signal; all re-run.
- An effect reading two signals re-runs when **either** changes.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Automatic dependency tracking via a current-observer reference — do **not** require
  the caller to declare dependencies.
- No timers, no async — updates propagate synchronously within `set`.
- Keep it simple: **no batching** and **no glitch-free guarantee** are required at this
  tier (a diamond dependency may re-run an effect more than once — that's expected here;
  the senior version fixes it).

## Example

```js
const count = signal(1)
const doubled = computed(() => count.get() * 2)

const log = []
const dispose = effect(() => log.push(doubled.get()))
// log === [2]  (effect ran immediately)

count.set(5)
// log === [2, 10]  (effect re-ran; computed re-derived)

count.set(5)   // Object.is-equal → no notification
// log === [2, 10]

dispose()
count.set(9)   // effect disposed → no re-run
// log === [2, 10]
```

## What a senior answer looks like

- A single **current-observer** reference, saved/restored around each run — no globals
  leaking between observers, correct nesting for computed-inside-effect.
- Each observer tracks its own subscriptions and **clears them before every re-run**, so
  dependencies are dynamic, not accumulated.
- `Object.is` (not `===`) for equality, so `NaN`/`±0` behave correctly.
- Iterating a **snapshot** of subscribers on notify, because an observer re-subscribes as
  it re-runs.
- Honest about the tier's limits: names the diamond/glitch problem and points to the
  batched, pull-based senior version rather than hand-waving it.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/23-signals-basic` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/23-signals-basic` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
