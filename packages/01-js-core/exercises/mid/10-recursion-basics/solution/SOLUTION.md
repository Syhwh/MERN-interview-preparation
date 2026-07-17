# Solution notes — Recursion Basics

## Approach

- `factorial` guards `n < 0` with a `RangeError`, treats `n <= 1` as the base case
  (covers `0` and `1`), and otherwise recurses `n * factorial(n - 1)`.
- `fib` rejects negatives, then computes **bottom-up iteratively**. Two running values
  (`prev`, `curr`) roll forward, giving O(n) time and O(1) space with no recursion depth
  at all — `fib(50)` is instant and can't overflow the stack.
- `deepSum` recurses only on arrays; a value counts toward the sum only when it's a
  `number` that isn't `NaN`. Everything else (strings, `null`, `undefined`, booleans) is
  silently skipped.
- `flattenTree` seeds the result with the node itself (pre-order), then recurses over
  `node[childrenKey] ?? []`. Defaulting the children to `[]` means leaves and
  empty-children nodes need no special branch.
- `power` bottoms out at `exp === 0 → 1` and recurses `base * power(base, exp - 1)`.

## Key decisions & tradeoffs

- **`fib` iterates instead of memoized recursion.** The contract only needs `fib(50)`
  fast without a stack overflow. Naive double recursion is O(2ⁿ); a memoized recursion is
  O(n) but still O(n) stack frames. The iterative form is O(n)/O(1) and the simplest thing
  that satisfies every constraint — worth naming the three options in an interview.
- **`deepSum` skips `NaN` explicitly.** `NaN` is a `number`, so without the
  `!Number.isNaN` guard a stray `NaN` would poison the whole sum. That guard is the
  correctness detail the tests probe.
- **`flattenTree` returns references, not clones.** Callers usually want to identify or
  mutate the original nodes; copying would break identity and cost memory. The `?? []`
  default keeps the traversal branch-free.

## Complexity

- `factorial`: O(n) time, O(n) stack. `fib`: O(n) time, O(1) space.
- `deepSum`: O(total elements). `flattenTree`: O(nodes).
- `power`: O(exp) time and stack (fast-exponentiation would cut it to O(log exp)).

## What interviewers probe next

- *"Why not memoize `fib` recursively?"* — It works and is O(n), but still uses O(n) stack
  frames; the iterative version avoids both the recomputation and the depth.
- *"How would you speed up `power`?"* — Exponentiation by squaring: `power(base, exp/2)²`
  for even `exp`, giving O(log exp).
- *"What about very large `factorial`/`fib`?"* — They exceed `Number.MAX_SAFE_INTEGER`;
  switching to `BigInt` preserves precision at the cost of `number` interop.
- *"Could `flattenTree` overflow the stack on a deep tree?"* — Yes; an explicit stack /
  iterative pre-order traversal removes the recursion-depth ceiling.
