# Solution notes — Factorial, Three Ways

## Approach

The same computation implemented to expose three distinct recursion topics.

- **`factorial`** — textbook recursion: `n === 0 ? 1n : BigInt(n) * factorial(n - 1)`.
  The base case `0! = 1n` terminates it; `1!` needs no special case because it reduces to
  `1 * factorial(0)`. This is deliberately the *non*-tail-recursive form: the multiply is
  work pending *after* the recursive call returns, so every frame stays live on the stack.

- **`factorialTail`** — the accumulator pattern. The running product is threaded through
  `acc`, and the multiply happens *before* the recursive call, putting that call in tail
  position (`return factorialTail(n - 1, acc * BigInt(n))`). In a TCO language this would run
  in constant stack space. It still returns the right answer here — but see the caveat.

- **`factorialTrampoline`** — stack safety without TCO. `factorialStep` **returns a thunk**
  (`() => factorialStep(n - 1, ...)`) instead of calling itself. `trampoline` is a driver
  loop that keeps invoking whatever thunk it gets until a non-function (the final `BigInt`)
  comes back. Because each step *returns* rather than *calls*, only one frame is ever on the
  stack — recursion depth is O(1), so `n = 100000` can't overflow it.

All three use `BigInt`: `21!` already exceeds `Number.MAX_SAFE_INTEGER`, so anything smaller
would silently round. `1n` seeds the base/accumulator and `BigInt(n)` lifts the counter —
mixing `Number` and `BigInt` in an arithmetic op throws, which keeps the types honest.

## Key decisions & tradeoffs

- **Why the trampoline at all, if `factorialTail` is "tail recursive"?** Because V8 (and
  every mainstream JS engine) does **not** implement tail-call optimization — the ES2015
  spec allows it but no shipping engine does it in practice. So `factorialTail` grows the
  stack exactly like `factorial` and overflows around the same `n`. The trampoline is the
  language-level workaround: convert stack recursion into heap-allocated thunks driven by a
  loop.
- **Trampoline vs a plain `for` loop.** A loop would compute the same product, but the
  exercise is about the *technique* of preserving a recursive formulation while bounding
  stack depth — useful for mutually-recursive or CPS code where a loop isn't a drop-in.
- **Validation at the boundary.** `assertNonNegativeInteger` runs on every call (including
  each recursive step), rejecting non-integers/negatives/non-numbers with `RangeError`
  before any arithmetic. Cheap, and it means a bad argument never produces a nonsense
  BigInt or an infinite descent.
- **Testing large `n` by divisibility.** `50000!` is a 213k-digit number; asserting it
  literally is impractical. Its trailing-zero count (`Σ floor(50000/5^k) = 12499`) gives an
  exact, cheap fingerprint: divisible by `10^12499` but not `10^12500`.

## Complexity

- Time: **O(n)** big-integer multiplications for all three. The multiplications themselves
  grow with the operand size, so the true cost is superlinear in bit-length — but that's
  inherent to computing an exact factorial, not a property of the recursion style.
- Stack: `factorial` and `factorialTail` are **O(n)** frames (they overflow for large `n`);
  `factorialTrampoline` is **O(1)** frames plus O(1) live thunks.

## What interviewers probe next

- *"Your `factorialTail` is tail-recursive — why does it still overflow?"* — Because JS
  engines don't do TCO. The syntactic tail call buys nothing at runtime; only the
  trampoline (or a loop, or an explicit stack) actually bounds the depth.
- *"Why `BigInt` instead of `Number`?"* — `Number` is exact only up to `2^53`; `21!` already
  blows past that and every larger factorial would be silently wrong. `BigInt` is exact and
  unbounded (at the cost of speed and no mixing with `Number`).
- *"Could you make the trampoline generic?"* — Yes: `trampoline` already accepts any
  thunk-returning computation. You'd pair it with a helper that wraps a function so its
  self-calls return thunks — the classic `trampoline`/`thunkify` combinator pair.
- *"How would you compute `factorial(1e6)` faster?"* — Switch from linear multiply to a
  divide-and-conquer product tree (multiply balanced halves), which keeps operands similar
  in size and lets sub-quadratic BigInt multiplication shine.
