# Solution notes — Set Operations

## Approach

Two building blocks carry the whole exercise:

1. **Normalize one side to a `Set`** so membership is O(1). `new Set(iterable)` accepts an
   array or a `Set` transparently, which is how every function takes "arrays or Sets" for
   free.
2. **Iterate the *other* side to preserve order**, filtering by membership and tracking a
   local `seen` set to de-duplicate the output.

- `union` and `dedupe` are one-liners: `[...new Set(...)]`. The `Set` constructor
  de-dupes with SameValueZero and spreading it back out preserves insertion order.
- `intersection` / `difference` build `inB = new Set(b)`, then walk `a`, pushing values
  that pass the membership test and haven't been emitted yet.
- `symmetricDifference` composes `difference(a, b)` then `difference(b, a)` — a-only
  followed by b-only. No new logic.
- `isSubset` short-circuits: the first element of `a` missing from `Set(b)` returns
  `false`; an empty `a` never enters the loop, so it's vacuously `true`.

## Key decisions & tradeoffs

- **`Set` membership over `Array.includes` in a loop**: `includes` is O(n) per check,
  making the nested version O(n·m). One `Set` build (O(m)) plus O(1) lookups is O(n+m).
- **SameValueZero comes for free**: `Set` already treats `NaN` as equal to `NaN` and
  `+0` as `-0`. No special-casing — the tests for those pass because we lean on the
  built-in, not despite it.
- **Objects compared by reference**: two `{v:1}` literals are different members. This is
  the correct default; structural equality would require a serialization key and a
  documented cost.
- **Return arrays, not Sets**: the spec asks for arrays; returning a `Set` would push the
  ordering/dedup contract onto the caller.
- **Local `seen` in intersection/difference**: needed because the *source* array may
  contain duplicates (`[2, 2, 3]`); the membership `Set` alone wouldn't stop us emitting
  `2` twice.

## Complexity

- All operations are O(n + m) time, O(n + m) space (the membership set plus the result).
- `union`/`dedupe`: O(n) via a single `Set` round-trip.

## What interviewers probe next

- *"Why does `NaN` de-dupe here when `NaN !== NaN`?"* — `Set` uses SameValueZero, not
  `===`; under that algorithm `NaN` equals `NaN` and `+0` equals `-0`.
- *"How would you support structural equality for objects?"* — Key each object by a stable
  serialization (or an id), dedupe on that key, and pay the serialization cost; call out
  that it breaks for cyclic or function-valued objects.
- *"Native set methods?"* — Modern engines ship `Set.prototype.union/intersection/
  difference/symmetricDifference/isSubsetOf`; worth naming while showing the hand-rolled
  version and that those return `Set`s, not ordered arrays.
- *"Is `union` order stable if inputs share elements?"* — Yes; the shared element keeps
  its position from `a` because the `Set` first-inserts it there.
