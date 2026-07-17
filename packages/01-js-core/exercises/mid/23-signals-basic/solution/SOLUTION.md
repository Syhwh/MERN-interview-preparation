# Solution notes — Signals (Basic Reactivity)

## Approach

Push-based reactivity built on one shared idea: a module-level `currentObserver`
reference that names the function currently running. Any `.get()` executed while it is
set subscribes that observer to the source it read.

Three moving parts:

1. **`signal`** — closes over a `value` and a `Set` of subscribers. `get()` calls
   `subscribe(subscribers)` (adds `currentObserver` if present) and returns the value.
   `set(next)` resolves an updater (`typeof next === 'function'`), short-circuits on
   `Object.is`, then notifies a **snapshot** of subscribers.

2. **`effect`** — an observer object `{ deps, notify }`. `run(observer, fn)` clears the
   observer's previous subscriptions, sets `currentObserver`, runs `fn`, and restores the
   previous observer in a `finally`. Running once immediately establishes the initial
   deps; `notify` just re-runs. `dispose()` unsubscribes and swaps `notify` for a no-op.

3. **`computed`** — both a *source* (it has its own subscriber set) and an *observer*
   (it has `deps` + `notify`). Lazy on first `get()`: it computes once, caches, and
   subscribes to whatever it read. When a dep changes, `notify` recomputes and — only if
   the derived value actually changed (`Object.is`) — notifies its own subscribers. So a
   reader (outer effect) subscribes to the computed, not transitively to the raw signals.

**Dynamic dependencies fall out for free**: `run` clears `observer.deps` before every
run, so each run resubscribes from scratch. An effect that stops reading a signal stops
re-running for it.

## Key decisions & tradeoffs

- **`Object.is`, not `===`**: makes `NaN`-to-`NaN` and `+0`-to-`-0` writes correctly
  no-op, matching every real signals library.
- **Snapshot on notify** (`[...subscribers]`): an effect re-subscribes to the same signal
  as it re-runs, mutating the live set mid-iteration. Copying first avoids skipped/looped
  observers.
- **Reverse links** (`observer.deps` is a set of subscriber-sets): O(1) unsubscribe
  without each source knowing about each observer's internals.
- **Save/restore `currentObserver`** rather than a stack array: computed-inside-effect
  nests correctly because each `run` restores its caller in `finally`.

## Complexity

- `get`: O(1). `set`: O(#direct subscribers) to notify (each may cascade).
- Space: O(edges) in the dependency graph.

## Known limitation (by design at this tier)

This is a **naive push** model with **no batching** and **no glitch-freedom**. In a
diamond — `a → b`, `a → c`, and an effect reading both `b` and `c` — setting `a` pushes
through `b` (re-run the effect) then through `c` (re-run it again). The effect runs
**twice**, and can briefly observe a mix of old/new values. Two writes in a row re-run
downstream effects once each rather than being coalesced.

The **senior version** (`exercises/senior/10-signals`) fixes this with a pull-based,
dirty-flag design: writes mark dependents stale and schedule effects; effects flush once;
computeds recompute lazily on read. It adds `batch`, lazy cached computeds, effect
cleanup, dynamic-dep unsubscription, and `untracked`.

## What interviewers probe next

- *"Why iterate a copy of the subscribers in `set`?"* — Because an effect re-subscribes to
  the signal as it re-runs; mutating the set during iteration would skip or double
  observers.
- *"Show me the diamond glitch."* — `a=signal`, `b=computed(a)`, `c=computed(a)`, effect
  reads `b`+`c`; `a.set(...)` re-runs the effect twice. Then explain the pull-based fix.
- *"How do dependencies stay current if the branch taken changes?"* — Every run clears the
  observer's deps first, so subscriptions are recollected each time; a no-longer-read
  signal is dropped.
- *"Where would a memory leak hide?"* — In never clearing reverse links on dispose. Here
  `dispose()` (and each re-run) unsubscribes from every source.
