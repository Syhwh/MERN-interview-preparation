# Solution notes — Generic Constraints

## Approach

Three small pieces, each showing a facet of constraint usage.

- **`merge<T extends object, U extends object>`** constrains both inputs to `object`
  (so spreading/assigning is meaningful) and returns the honest intersection `T & U`.
  `Object.assign({}, a, b)` merges into a **fresh** target — inputs stay untouched —
  and, because `b` is the later source, its keys win on conflict.
- **`pluckById<T extends Identifiable>`** constrains the element type to have an `id`,
  which is exactly what the lookup needs. The array is `readonly T[]` because the
  function only reads. Returns `T | undefined` via `Array.find`.
- **`Repository<T extends Identifiable = Identifiable>`** pairs a constraint with a
  **default**: callers get a precise `Repository<User>` when they specify, and a
  usable `Repository<Identifiable>` when they don't. Storage is a `Map` keyed by id,
  giving O(1) `add`/`get`/`remove` and insertion-ordered `list`.

## Key decisions & tradeoffs

- **`extends object` on `merge`**: without it, `merge(1, 2)` would compile and produce
  nonsense. The constraint makes the intersection meaningful and rejects primitives.
- **Intersection return over a widened object**: `T & U` preserves both input shapes
  precisely, so the caller keeps full field types — not a lossy `Record<string,
  unknown>`.
- **Fresh target, no mutation**: `Object.assign({}, a, b)` (or `{ ...a, ...b }`) avoids
  the classic bug of mutating the first argument. The cost is one allocation.
- **Default type parameter**: `= Identifiable` is the ergonomic default; it must
  itself satisfy the constraint (`Identifiable extends Identifiable`), which it does.
- **`readonly T[]` input**: advertises that `pluckById` won't mutate the array and lets
  callers pass readonly arrays.

## Complexity

- `merge`: O(k) in total keys. `pluckById`: O(n) linear scan. `Repository`
  `add`/`get`/`remove`: O(1); `list`: O(n).

## What interviewers probe next

- *"Why does `b` win in `merge`?"* — Spread/assign apply sources left-to-right; the
  last write wins. Flipping the argument order flips precedence.
- *"`pluckById` is O(n) — when does that matter?"* — For repeated lookups, index by id
  once (a `Map`) — which is exactly what `Repository` does; `pluckById` is for one-off
  scans over a plain array.
- *"Could the constraint be tighter, e.g. a branded id?"* — Yes: constrain to
  `{ id: Brand<string, 'UserId'> }` to prevent mixing id namespaces; discuss the
  ergonomics/verbosity tradeoff.
- *"Why not mutate in `merge` for speed?"* — Shared-reference bugs. A pure merge is
  safe to call on values you don't own; document loudly if you ever mutate.
