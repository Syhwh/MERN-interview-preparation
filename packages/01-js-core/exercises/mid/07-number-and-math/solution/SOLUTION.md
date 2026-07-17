# Solution notes — Number & Math Helpers

## Approach

- `clamp` composes `Math.min`/`Math.max`: `min(max, max(min, n))`. No branches, and it
  behaves correctly for values below, inside, and above the range.
- `roundTo` scales by `10**decimals`, rounds, and unscales. This is the conventional
  approach and intentionally inherits IEEE-754's rough edges.
- `inRange` is the literal half-open predicate `n >= start && n < end`.
- `average` short-circuits the empty case to `NaN` (an undefined mean), otherwise sums
  with `reduce` and divides by length.
- `range` infers direction from `start` vs `end`, walks by the absolute `step` magnitude,
  and throws on a zero step so it can never spin forever.

## Key decisions & tradeoffs

- **`roundTo(1.005, 2) === 1`, and that's correct.** `1.005` cannot be represented
  exactly in a double; the nearest value is `1.00499999999999989…`, so `Math.round(100.499…)`
  is `100`, giving `1`. Fixing this "properly" needs decimal-aware rounding
  (e.g. `Number(n.toFixed(decimals))` — which has its *own* quirks, or a decimal library).
  For a display helper the scaling approach is the honest, standard choice; the tests pin
  the real behavior so nobody is surprised in review.
- **`average([])` is `NaN`, not `0`.** `0` is a real mean (of `[0]`, say); returning it
  for "no data" would be a silent lie. `NaN` forces the caller to decide what an empty
  set means.
- **`range` step is a magnitude, direction inferred.** Callers don't have to remember to
  pass a negative step to count down — passing `range(5, 0)` just works. The zero-step
  guard converts an infinite loop into a loud error.

## Complexity

- `clamp`, `roundTo`, `inRange`: O(1).
- `average`: O(n). `range`: O(length of output).

## What interviewers probe next

- *"How would you make `roundTo` behave like decimal rounding?"* — Discuss `toFixed`
  (string-based, still float-limited), scaling with an epsilon nudge, or a decimal type.
  Name the tradeoff: correctness vs simplicity vs a dependency.
- *"Why half-open `inRange`?"* — Half-open intervals tile without overlap (`[0,10)`,
  `[10,20)`), which is how paging, bucketing, and array slices compose.
- *"What if `range` gets a fractional step?"* — It works, but floating-point accumulation
  can drift; for many steps, compute `start + i * step` from an index instead of
  repeatedly adding.
