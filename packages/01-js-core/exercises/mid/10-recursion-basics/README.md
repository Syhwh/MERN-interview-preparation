# 10 — Recursion Basics

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: recursion, memoization, tree traversal, base cases

## Statement

Recursion is the natural shape for problems defined in terms of themselves — factorials,
Fibonacci, and anything tree-shaped. The skill isn't writing a clever recursive call;
it's nailing the base case, keeping the recursion cheap, and knowing when naive recursion
would blow up. This exercise exercises exactly that judgment.

Implement five functions.

## Requirements

1. `factorial(n)` — `n!` for a non-negative integer. `factorial(0) === 1`. A negative `n`
   throws a `RangeError`.
2. `fib(n)` — the `n`-th Fibonacci number with `fib(0) === 0`, `fib(1) === 1`. It must
   compute `fib(50)` **quickly** and without a stack overflow, so naive double recursion
   is out — memoize (or iterate). A negative `n` throws a `RangeError`.
3. `deepSum(nested)` — the sum of every **number** found anywhere in an arbitrarily nested
   array. Non-number values are ignored; `NaN` is skipped.
4. `flattenTree(node, childrenKey = 'children')` — given a tree `node` whose children live
   under `node[childrenKey]`, return a flat array of every node in **pre-order** (the node
   itself, then each child's subtree, left to right). A node with no children key, or an
   empty children array, is a leaf.
5. `power(base, exp)` — `base ** exp` for a non-negative integer `exp`, computed
   recursively. `power(base, 0) === 1`.

## Edge cases you must handle

- `factorial(0)` and `power(base, 0)` return `1`.
- `factorial(-1)` and `fib(-1)` throw `RangeError`.
- `fib(50)` returns `12586269025` **fast** (memoized, no exponential blowup, no overflow).
- `deepSum([])` is `0`; mixed arrays skip non-numbers and `NaN`.
- A tree node with no `children` key, or an empty children array, contributes just itself.

## Constraints

- No external libraries. Plain modern JS (ESM).
- `flattenTree` returns node **references**, in pre-order, not copies.
- `fib` must not recompute subproblems exponentially.

## Example

```js
factorial(5)                        // 120
fib(10)                             // 55
deepSum([1, [2, [3, 'x']], 4])      // 10
power(2, 10)                        // 1024

const tree = {
  id: 'a',
  children: [{ id: 'b' }, { id: 'c', children: [{ id: 'd' }] }],
}
flattenTree(tree).map((n) => n.id)  // ['a', 'b', 'c', 'd']
```

## What a strong answer looks like

- Guard clauses first: the `RangeError` checks and base cases sit at the top, so the
  recursive body only handles the general case.
- `fib` memoizes (a closure-scoped `Map`/array) or iterates — the candidate can articulate
  *why* naive `fib(n-1) + fib(n-2)` is O(2ⁿ) and unacceptable here.
- `deepSum` recurses on arrays and treats `typeof x === 'number' && !Number.isNaN(x)` as
  the only additive case — no `flat()` shortcut that would obscure the recursion.
- `flattenTree` pre-order is expressed as "push self, then recurse over children",
  defaulting the children list to `[]` so leaves need no special branch.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/10-recursion-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/10-recursion-basics` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
