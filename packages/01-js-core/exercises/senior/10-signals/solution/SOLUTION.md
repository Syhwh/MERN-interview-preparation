# Solution notes — Signals (Robust Reactivity)

## Approach

A **pull-based** graph with a three-state dirty flag per derived node (`CLEAN`,
`CHECK`, `DIRTY`). The invariant that makes it glitch-free: **writes never compute**.
They only mark staleness and schedule effects; all actual computation happens on read
(computeds) or during a single flush (effects).

The lifecycle:

1. **Write** — `signal.set` compares with `Object.is` and short-circuits equal values.
   Otherwise it walks dependents via `markStale`: direct observers become `DIRTY`, their
   transitive observers become `CHECK`, and any effect encountered is added to
   `pendingEffects`. A `wasClean` gate ensures each subtree is walked once per commit.
2. **Commit / flush** — after the outermost `set`/`batch`, `flush` drains
   `pendingEffects` (a `Set`, so an effect scheduled by two writes appears once). Each
   effect is brought up to date via `updateIfNecessary`.
3. **Read** — `readSource` first calls `updateIfNecessary` on a computed, then records the
   dependency edge. `updateIfNecessary` is the heart of laziness: on `CHECK` it verifies
   each source (recomputing dirty computeds on demand); it recomputes the node itself only
   if a source's recompute flipped it to `DIRTY`.

**Why the diamond runs once, consistently.** `a.set` marks `b` and `c` `DIRTY` and
schedules the effect `d` (as `CHECK`). Flush pulls `d`: it's `CHECK`, so it verifies its
sources — recomputing `b` (now `DIRTY` → new value) flips `d` to `DIRTY`; `d` then
recomputes, reading `b` and `c`, and pulling `c` lazily gives its fresh value. `d` runs
exactly once and sees `b` and `c` both consistent with the new `a`.

**Why `CHECK` matters.** A `CHECK` node whose sources all recompute to *unchanged* values
never becomes `DIRTY`, so it settles back to `CLEAN` without recomputing — and its own
dependents never fire. That's how `computed(() => n.get() > 0)` staying `true` across
`n: 1 → 2` prevents everything downstream from recomputing.

**Dynamic dependencies.** `updateNode` clears the node's outgoing edges before each run
and recollects them as the function reads. A branch no longer taken drops that edge, so
the source stops scheduling the node.

**Cleanup.** An effect's returned function is stored as `cleanupFn` and invoked by
`runCleanup` at the start of every re-run and once on `dispose` — always with the value
closed over by the run that registered it.

**`batch` / `untracked`.** `batch` increments `batchDepth` (flush is a no-op while > 0)
and flushes on the outermost exit. `untracked` sets a flag that makes `readSource` skip
edge recording while still returning fresh values.

## Key decisions & tradeoffs

- **Pull vs push**: pull is what buys glitch-freedom and laziness. The cost is that reads
  do work (`updateIfNecessary`); amortized it is cheap because `CLEAN` reads are O(1).
- **Three states, not two**: `CHECK` is the mechanism that avoids recomputing a subtree
  when an intermediate value is unchanged. With only `DIRTY` you'd recompute the whole
  cone on every write.
- **Synchronous flush at the outermost commit**: simplest to reason about and test; a
  production system might schedule on the microtask queue to coalesce across an event
  handler. The reentrancy guard (`flushing`) keeps a write-inside-an-effect from starting a
  nested flush — its scheduled effects are drained by the running loop.
- **`Set` for scheduling**: dedupes effects hit by multiple writes in a batch; the drain
  loop re-checks `size` so cascades (effects that write) are handled.
- **No scheduling inside `updateNode`'s computed branch**: every transitively-affected
  effect is already scheduled at write time by `markStale`, so recompute only *upgrades*
  observer states — no effect can be missed.
- **Edge storage as arrays with `indexOf`/`splice`**: fine for interview scale; a
  production lib uses index back-pointers (source-slots) for O(1) unlinking.

## Complexity

- `signal.get` / clean `computed.get`: O(1).
- `signal.set`: O(size of the dependent cone) to mark + schedule.
- `computed` recompute: O(#sources) to verify on `CHECK`, plus the cost of `fn`.
- Flush: each scheduled effect runs at most once per commit.
- Space: O(edges) in the graph; edges are released on re-run and dispose (no leaks).

## What interviewers probe next

- *"Where's the glitch in the push version, exactly?"* — A write pushes through `b`
  (re-run the effect with new `b`, old `c`) then through `c` (re-run again). Two runs, one
  intermediate observed with mixed values. Pull defers the effect to a single flush.
- *"Why is `computed` lazy instead of eager?"* — Eager recomputes derivations nobody reads
  and forces evaluation order. Lazy + cached means work happens only on demand and only
  when a dependency truly changed.
- *"What if an effect writes a signal it reads?"* — That's a cycle; this design would
  re-schedule and loop. Production libs add a re-entrancy/iteration cap or forbid writes in
  computeds. Worth stating the guard you'd add.
- *"Sync flush vs microtask?"* — Sync is deterministic and easy to test but re-runs per
  outermost commit; a microtask flush coalesces an entire event handler's writes at the
  cost of "effects haven't run yet" surprises right after a `set`.
- *"How do you know an effect is scheduled before its computed dep recomputes?"* —
  `markStale` walks the whole dependent cone at write time and schedules every effect in it;
  computed recompute during flush only upgrades states, never introduces a new effect.
