# Solution notes — Event Emitter (build your own)

## Approach

A `Map<string, Record[]>` where each `Record` is `{ listener, once }` — one object per
registration. Storing **records, not bare functions** is the decision everything else
falls out of:

- `on`/`once` push a record and return a closure over *that record*; unsubscribe calls
  `#remove(event, record)`, which uses `indexOf(record)` and no-ops when the record is
  gone — so the unsubscribe is **idempotent** and duplicate registrations stay distinct.
- `off(event, listener)` scans from the end and removes the most-recent matching record,
  so registering the same function twice needs two `off` calls.
- `once` is **remove-then-invoke** inside `emit`: the record is spliced out *before* the
  listener runs, so a recursive re-emit can't re-fire it and a throwing listener still
  leaves the registry clean.
- `emit` iterates `records.slice()` — a copy — so removing a `once` (or a listener that
  unsubscribes during dispatch) never shifts the live array mid-loop.
- `#remove` deletes the whole map entry when a list empties, so churning through many
  distinct event names doesn't leak empty arrays.

## Key decisions & tradeoffs

- **Records vs. two parallel arrays** (functions + a "once" flag set): records keep the
  once-ness attached to the exact registration, which is what lets `off` and unsubscribe
  target one instance among duplicates. Parallel arrays force index juggling.
- **Copy-on-emit**: O(n) per emit for the slice. For a basic emitter that's the right
  trade — it makes mid-dispatch mutation trivially safe. A hot path could snapshot only
  when a `once` is present, but that's premature here.
- **Return `this` from `off`/`removeAllListeners`** for fluent chaining, matching Node's
  emitter ergonomics.
- **Validate the listener type** up front; a silent non-function registration turns into
  a baffling `TypeError` at emit time otherwise.

## Complexity

- `on`/`once`: O(1) amortized push. `emit`: O(n) over the event's listeners (plus the
  slice). `off`/unsubscribe: O(n) to locate the record. `listenerCount`: O(1).

## Next level

This is the simplified emitter. The senior build — `senior/06-event-emitter` — adds the
parts deliberately dropped here:

- **Emit-time snapshot semantics** as a *contract*: listeners added during an emit are
  excluded, listeners removed during an emit still run if they were in the snapshot
  (this version copies for safety but doesn't test those guarantees).
- **The `'error'` convention**: `emit('error', err)` with no listeners *throws* `err`, so
  an unheard failure is loud rather than silent.
- **Symbol event keys** alongside strings, and `eventNames()`.

## What interviewers probe next

- *"What happens if a listener throws?"* — Here it propagates to the `emit` caller and
  the `once` cleanup already ran, so state stays consistent; the senior version pins this
  down as an explicit policy.
- *"Why copy the array in `emit`?"* — To make add/remove during dispatch safe; without it,
  splicing a `once` mid-loop skips the next listener.
- *"How do you prevent listener leaks?"* — Return unsubscribe handles, delete empty map
  entries, and (in production) warn past a max-listener threshold like Node does.
