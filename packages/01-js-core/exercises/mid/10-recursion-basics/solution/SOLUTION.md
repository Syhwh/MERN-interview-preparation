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
- `flattenTree` pushes the node itself (pre-order), then walks its children, validating
  three things first: the key is an **own** property, the value is nullish (leaf) or an
  **array**, and the child is not already on the current path (cycle).
- `power` bottoms out at `exp === 0 → 1` and recurses by **squaring**: compute
  `power(base, ⌊exp/2⌋)` once, square it, and multiply by `base` when `exp` is odd.

## Key decisions & tradeoffs

- **`fib` iterates instead of memoized recursion.** The contract only needs `fib(50)`
  fast without a stack overflow. Naive double recursion is O(2ⁿ); a memoized recursion is
  O(n) but still O(n) stack frames. The iterative form is O(n)/O(1) and the simplest thing
  that satisfies every constraint — worth naming the three options in an interview.
- **`deepSum` skips `NaN` explicitly.** `NaN` is a `number`, so without the
  `!Number.isNaN` guard a stray `NaN` would poison the whole sum. That guard is the
  correctness detail the tests probe.
- **`flattenTree` returns references, not clones.** Callers usually want to identify or
  mutate the original nodes; copying would break identity and cost memory.
- **`power` squares rather than stepping.** This is not a micro-optimization — it is what
  makes the documented contract reachable. The contract says a too-large result "overflows
  to `Infinity`, not an error", but a linear `base * power(base, exp - 1)` exhausts the
  stack around `exp ≈ 10⁴`, so it throws a `RangeError` exactly where `Infinity` was
  promised. At O(log exp) depth, `power(2, 1e9)` is ~30 frames and returns `Infinity` as
  specified. When an algorithm choice decides whether a contract can be honored, it stops
  being a tradeoff.
- **`flattenTree` validates rather than coerces.** Three separate hazards, each with a
  silent failure mode if unguarded: reading `childrenKey` off the prototype chain
  traverses children the node does not own; a non-array `children` gets walked by
  `for...of` (a string yields its characters as "nodes"); and a cycle recurses until
  "Maximum call stack size exceeded" — an error naming neither the function nor the data.
  Malformed trees should be loud.
- **Cycle detection is path-scoped, not visit-scoped.** The `Set` is added to on the way
  down and removed on the way back up, so a node legitimately shared between two siblings
  is traversed twice rather than being misreported as a cycle. A global "ever seen" set
  would be simpler and wrong.
- **Accumulate with `result.push(node)`, never `result.push(...subtree)`.** Spreading
  passes each descendant as a separate argument and throws past ~125k of them — and the
  engine reports it as "Maximum call stack size exceeded", which sends you hunting for a
  recursion bug that isn't there.

## Complexity

- `factorial`: O(n) time, O(n) stack. `fib`: O(n) time, O(1) space.
- `deepSum`: O(total elements). `flattenTree`: O(nodes) time, O(depth) stack.
- `power`: O(log exp) time and stack.

## What interviewers probe next

- *"Why not memoize `fib` recursively?"* — It works and is O(n), but still uses O(n) stack
  frames; the iterative version avoids both the recomputation and the depth.
- *"What about very large `factorial`/`fib`?"* — They exceed `Number.MAX_SAFE_INTEGER`.
  `fib(78)` is the last exact result; `fib(79)` is silently wrong — no throw, no warning,
  just a number that is off. `factorial` reaches `Infinity` at `171!`. `BigInt` preserves
  precision at the cost of `number` interop. Knowing *where* the silent boundary sits is
  the answer; "it gets imprecise eventually" is not.
- *"Could `flattenTree` still overflow the stack?"* — Yes, on a **deep** tree; the cycle
  guard bounds infinite recursion, not legitimate depth. An explicit stack / iterative
  pre-order traversal removes the ceiling entirely.
- *"Why throw on a cycle instead of just skipping the repeat?"* — Skipping silently
  returns a partial answer for input that isn't a tree. Throwing forces the caller to
  decide. If deduplicating is genuinely wanted, that's a different function with a
  different name.
