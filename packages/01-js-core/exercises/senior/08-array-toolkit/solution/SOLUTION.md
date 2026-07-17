# Solution notes — Array Toolkit

## Approach

Four small functions and one shared insight: **let the platform's data structures do
the semantics**.

- **`flattenDepth`** — a recursive `flattenInto(out, arr, depth)` that threads one
  shared output array through the recursion (no per-level intermediates, no `concat`
  churn). The loop is index-based on purpose: `i in arr` is what distinguishes a hole
  from a stored `undefined`, giving native `flat()` hole semantics at every depth —
  including `depth: 0`, which falls out as a dense shallow copy with zero special
  casing. Only `Array.isArray(value)` recurses; Sets and strings are values, not
  levels. `depth - 1` per level makes `Infinity` work for free.

- **`groupBy`** — a single pass inserting into a `Map`. That one choice buys all
  three requirements: SameValueZero key comparison (`NaN` keys converge, object keys
  compare by identity), O(1) bucket lookup, and first-seen key iteration order —
  `Map` remembers insertion order and `set` on an existing key does not move it.

- **`uniqueBy`** — the same pass with a `Set` of seen keys: `has`/`add` are
  SameValueZero and O(1), so the whole thing is O(n) with exactly one `keyFn` call
  per item. The `indexOf`-based version this replaces is O(n²) *and* loses `NaN`
  (because `indexOf` uses strict equality).

- **`chunk`** — plain iterator-protocol consumption (`for...of`), so arrays,
  generators, and Sets all work identically. The `size` guard
  (`Number.isInteger(size) && size > 0`, rejecting `0`/negatives/fractions/`NaN`
  with `RangeError`) runs **before** the loop: consuming a generator and *then*
  throwing would be an observable, unrecoverable side effect.

A tiny shared generator, `presentValues`, feeds `groupBy`/`uniqueBy`: for arrays it
walks indices with the `in` check (holes skipped, so `keyFn` never sees a value that
was never written); for anything else it delegates to the iterable.

## Key decisions & tradeoffs

- **`Map`/`Set` as the comparison semantics, not just as containers.** Hand-rolling
  SameValueZero (`x === y || (x !== x && y !== y)`) is possible but is exactly the
  kind of cleverness the standard library already encodes; using it is the senior
  move, and explaining *why* `NaN` works (`Map`/`Set` use SameValueZero, not `===`)
  is the interview signal.
- **Two hole models, chosen per function.** Index+`in` where the contract says
  "skip holes" (`flattenDepth`, and `keyFn` inputs for `groupBy`/`uniqueBy`);
  iteration protocol for `chunk`, where holes don't exist by construction
  (`for...of` on a sparse array yields `undefined`, it never "skips"). Knowing that
  `for...of` and `Object.keys` disagree about holes is the crux of this exercise.
- **`groupBy` returns a `Map`, not an object.** Object keys would coerce everything
  to strings — collapsing `1` and `'1'`, all objects into `'[object Object]'` — and
  inherit prototype pollution hazards (`__proto__` as a group key). The `Map` also
  carries the first-seen ordering guarantee the README demands.
- **Fail fast, loudly, with types callers can branch on**: `TypeError` for a wrong
  input kind, `RangeError` for an out-of-domain number — matching platform
  conventions (`Array.prototype.fill` et al. throw `RangeError` the same way).

## Complexity

- `flattenDepth`: O(total elements visited) time; recursion depth is the nesting
  depth. Output array grows amortized O(1) per push.
- `groupBy` / `uniqueBy`: O(n) time, one `keyFn` call per item, O(n) space.
- `chunk`: O(n) time, O(n) space; the input is consumed exactly once.

## What interviewers probe next

- *"Why does `for...of` see holes but `Object.keys` doesn't?"* — Iteration protocols
  index from 0 to `length` and read missing properties as `undefined`; key-based
  operations enumerate only own properties that exist. Sparse arrays are the one
  place these two views of the same array diverge.
- *"Why not recurse `flattenDepth` via `reduce` + `concat`?"* — Each `concat`
  copies the accumulator, making it O(n²) on wide inputs; the shared `out` array
  keeps it linear. Also easy to blow the stack? Only at extreme nesting — an
  explicit stack (iterative) is the fix if depth is adversarial.
- *"How would `groupBy` change to return an object for JSON serialization?"* — Only
  safely for string keys; you'd document the coercion, guard `__proto__`, or better,
  serialize the `Map` explicitly (`Object.fromEntries` when keys are known strings).
- *"Make `chunk` lazy?"* — Turn it into a generator yielding chunks on demand
  (`function* chunk(...)`), keeping eager validation by validating in a wrapper
  before returning the generator — the same eager-throw pattern this solution
  already demonstrates.
