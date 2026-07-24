# Solution — Function & array types

## Approach

Four small pieces, each naming a shape TypeScript should infer or enforce:

- **`Comparator<T>`** is a function-type alias — `(a: T, b: T) => number` — the exact
  contract `Array.prototype.sort` expects. Naming it once lets `sortWith` (and callers)
  reuse it instead of re-spelling the signature.
- **`transform<A, B>(arr, fn)`** is a `map`-shaped generic. `A` (input element) and `B`
  (output element) are both inferred from the call site, so `transform([1, 2], n => n > 1)`
  yields `boolean[]` with no annotations — the generic *carries* the type through.
- **`sortWith<T>(arr, cmp)`** copies before sorting (`[...arr].sort(cmp)`) because
  `sort` mutates in place; returning a fresh array keeps the input untouched.
- **`minMax(nums)`** returns a **tuple** `[number, number]`, not `number[]`. The tuple type
  promises callers exactly two numbers, so `const [lo, hi] = minMax(xs)` is fully typed and
  a third destructured slot is a compile error.

## Key decisions & tradeoffs

- **Tuple over array** for `minMax`: `number[]` would let `const [a, b, c] = minMax(xs)`
  compile with `c: number` (wrong). The tuple makes the arity part of the type.
- **Copy-before-sort**: the alternative — sorting in place and returning the same array — is
  a mutation bug the moment a caller still holds the original. The copy is O(n) and worth it.
- **`readonly` inputs**: `transform`/`sortWith`/`minMax` take `readonly` arrays so the
  signature promises it won't mutate the caller's data.
- **`RangeError` on empty `minMax`**: there is no minimum of nothing; throwing the right
  error type beats returning `[Infinity, -Infinity]` or `NaN`.

## Complexity

`transform` and `sortWith`'s copy are O(n); `sortWith`'s sort is O(n log n); `minMax` is
O(n). All allocate one new array — none mutate the input.

## What interviewers probe next

- **"Why a tuple instead of `number[]` for `minMax`?"** Arity safety — the tuple encodes
  "exactly two" so mis-destructuring is a compile error.
- **"`transform` is just `Array.prototype.map` — why write it?"** To practice a generic that
  infers two type parameters from its arguments; the same `<A, B>` shape underlies most
  higher-order utilities.
- **"What does `readonly T[]` buy you here?"** It makes the no-mutation promise part of the
  type, so a body that accidentally `push`es to the input fails to compile.
