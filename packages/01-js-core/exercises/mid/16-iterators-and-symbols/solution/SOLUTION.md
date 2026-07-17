# Solution notes — Iterators and Symbols

## Approach

`NumberRange` implements the iteration protocol with a **generator method**,
`*[Symbol.iterator]()`. This is the crux: every `for...of`, spread, `Array.from`, and
destructuring call invokes `[Symbol.iterator]()` to get a **fresh** iterator, so the range
is re-iterable and stateless between iterations. The instance stores only `start`, `end`,
and `step` — values are produced on demand inside the generator loop, so a range with
`end = 1e9` costs nothing until something actually pulls values from it.

The loop direction is chosen from the sign of `step` (`< end` for positive, `> end` for
negative), and `step === 0` is rejected in the constructor so iteration can't spin
forever.

`take` is deliberately lazy: it iterates with `for...of` and `break`s once it has `n`
values. Because a generator only advances when its consumer asks for the next value,
breaking early means the source is never driven past the `n`th element — that's what makes
`take(new NumberRange(0, 1e9), 5)` return instantly instead of hanging.

`toArray` is just `[...iterable]` — it works for any iterable precisely because it relies
on the same protocol, so strings, `Set`s, generators, and `NumberRange` all flow through
unchanged.

## Key decisions & tradeoffs

- **Generator method over a hand-written `next()`**: a generator gives us a spec-correct
  `{ value, done }` iterator, `return`/`throw` propagation, and a new iterator per call for
  free. Hand-rolling `next()` is more code and easy to get the `done` flag wrong.
- **Laziness is the whole point**: storing only the three numbers (not a pre-built array)
  is what lets ranges be huge or effectively infinite. `take` preserves that by never
  over-consuming.
- **`end` exclusive**: matches `Array`/`String` indexing and Python's `range`, the least
  surprising convention; tested at the boundary (`NumberRange(5, 5)` is empty).
- **`take(_, 0) → []` and `n > length → whole sequence`**: both fall out of the
  `if (n <= 0) return []` guard plus the natural end of iteration — no special casing.

## Complexity

- Iterating a `NumberRange` of length k: O(k) time, O(1) space (nothing materialized).
- `take(iterable, n)`: O(min(n, length)) — stops early. O(n) space for the result.
- `toArray`: O(length) time and space.

## What interviewers probe next

- *"Iterable vs iterator?"* — An *iterable* has `[Symbol.iterator]()`; an *iterator* has
  `next()` returning `{value, done}`. A generator object is both (its `[Symbol.iterator]`
  returns itself), which is why a raw generator is single-use while `NumberRange` — whose
  method returns a *new* generator each call — is re-iterable.
- *"Why is `take` on an infinite range safe?"* — Pull-based iteration: the generator
  computes the next value only when asked; `break` stops asking.
- *"How would you add `map`/`filter` lazily?"* — Wrap the source in another generator that
  yields transformed/filtered values on demand — composable lazy pipelines (the shape of
  the newer Iterator Helpers proposal, `Iterator.prototype.map/filter/take`).
- *"What breaks if you make `[Symbol.iterator]` a plain method returning `this`?"* — The
  range becomes single-use and stateful; a second `for...of` would see it exhausted.
