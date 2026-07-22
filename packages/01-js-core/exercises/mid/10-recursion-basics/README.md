# 10 — Recursion Basics

**Difficulty**: Mid-Senior · **Time box**: 45 min · **Topics**: recursion, memoization, tree traversal, base cases, input validation

## Statement

Recursion is the natural shape for problems defined in terms of themselves — factorials,
Fibonacci, and anything tree-shaped. The skill isn't writing a clever recursive call;
it's nailing the base case, validating inputs, keeping the recursion cheap, and knowing
when naive recursion would blow up. This exercise tests exactly that judgment — and the
test suite is deliberately unforgiving of "works for the sample" implementations.

Implement five functions.

## Requirements & contract

### `factorial(n)`
- `n!` for a **non-negative integer**. `factorial(0) === 1`, `factorial(1) === 1`.
- A negative `n` **or** a non-integer `n` throws a `RangeError`.
- Returns a `Number`, exact through `18!`; beyond that `Number` loses integer precision —
  that's expected here (see `25-recursion-factorial` for the BigInt/stack-safe variant).

### `fib(n)`
- The `n`-th Fibonacci number: `fib(0) === 0`, `fib(1) === 1`.
- A negative `n` **or** a non-integer `n` throws a `RangeError`.
- Must run in **linear time** — memoize or iterate. Naive `fib(n-1) + fib(n-2)` is O(2ⁿ)
  and will time out on the performance test. Results must be exact through `fib(78)`.

### `deepSum(nested)`
- The sum of every **finite number** found anywhere in an arbitrarily nested **array**.
- Recurses into **arrays only**. A plain object is ignored (object traversal is
  `28-recursion-nested-walk`'s job), not recursed.
- **Not summed**: `NaN`, `Infinity`, `-Infinity`, and non-numbers. Strings are **never**
  coerced (`'1'` contributes nothing). Array holes are skipped. Decimals and negatives
  are summed. `deepSum([])` is `0`.
- Must not mutate its input.

### `flattenTree(node, childrenKey = 'children')`
- Return a flat array of every node in **pre-order** (the node itself, then each child's
  subtree, left to right).
- Children live under `node[childrenKey]`. A missing key, `undefined`, `null`, or an empty
  array means the node is a leaf. Sibling order is preserved.
- The key is read as an **own** property. A node created with
  `Object.create({ children: [...] })` is a **leaf** — inherited children are never
  traversed.
- A `children` value that is present but **not an array** (a string, a number, an
  array-like object) is malformed data and throws a `TypeError`. Without that guard
  `for...of` walks a string's characters and silently yields bogus nodes.
- A **cycle** (`parent → child → parent`, or a node listed as its own child) throws a
  `TypeError` rather than exhausting the stack. Detection tracks the current path, so the
  same node appearing twice as a **sibling** is legitimate sharing, not a cycle.
- Works for nodes with **any** shape — do not assume an `id` or any particular property.
- Must not mutate the tree.
- Accumulate with a loop push, not `result.push(...flattenTree(child))`: spreading passes
  every descendant as a separate argument and throws past roughly 125k of them.

### `power(base, exp)`
- `base ** exp` for a **non-negative integer** `exp`, computed recursively.
- A negative `exp` **or** a non-integer `exp` throws a `RangeError` (no infinite recursion).
- `power(base, 0) === 1` for any base (including `power(0, 0) === 1`); `power(0, n>0) === 0`.
- `base` may be negative (sign follows even/odd `exp`) or any number. A result too large
  for `Number` overflows to `Infinity` — that's acceptable, not an error.
- Must use **O(log exp)** recursion depth — exponentiation by squaring, not one frame per
  unit of `exp`. This is what makes the overflow rule above actually reachable: a linear
  `base * power(base, exp - 1)` exhausts the stack around `exp ≈ 10⁴`, so it throws a
  `RangeError` exactly where the contract promises `Infinity`. `power(2, 1e9)` must return
  `Infinity`, not throw.

## Edge cases you must handle

- `factorial(0)`/`factorial(1)`/`power(base, 0)` → `1`; `power(0, 5)` → `0`.
- `factorial(-1)`, `factorial(2.5)`, `fib(-1)`, `fib(3.5)`, `power(2, -1)`, `power(2, 0.5)`
  → `RangeError`.
- `fib(70)` returns exactly `190392490709135` **fast** (proves no exponential blowup).
- `deepSum([])` → `0`; `deepSum([NaN, 1])` → `1`; `deepSum(['1', 2])` → `2`;
  `deepSum([Infinity, 1])` → `1`; `deepSum([1, [2, [3, [4]]]])` → `10`.
- `flattenTree` on a node with no children key, an empty array, or a custom `childrenKey`;
  wide trees (all siblings visited, not just the first); nodes carrying arbitrary metadata.
- `flattenTree(Object.create({ children: [x] }))` → just that node (inherited children are
  not traversed); `flattenTree({ children: 'ab' })` → `TypeError`; a cyclic tree →
  `TypeError`; a subtree of 200 000 children → works.
- `power(-2, 3)` → `-8`; `power(-2, 4)` → `16`; a huge exp → `Infinity` (`power(2, 1e9)`
  returns `Infinity` rather than blowing the stack).
- `fib(78)` is the **last exactly-representable** result (`8944394323791464`). `fib(79)`
  exceeds `Number.MAX_SAFE_INTEGER` and is silently inexact — it does not throw, which is
  precisely why the contract stops guaranteeing exactness there.
- `factorial(171)` → `Infinity` (float overflow, not an error); `factorial` overflows long
  before its recursion depth becomes a problem.
- None of the functions mutate their inputs; repeated calls are deterministic.

## Constraints

- No external libraries. Plain modern JS (ESM). Solutions must be recursive (except `fib`,
  which may iterate — the point there is linear time, not the recursion itself).
- `fib` must not recompute subproblems exponentially.

## Examples and mental models

These examples describe the observable behavior. They are intended to make the task
clear without prescribing a particular implementation.

### `factorial`: reduce the problem by one

Factorial multiplies every positive integer from `n` down to `1`:

```text
factorial(4)
= 4 * factorial(3)
= 4 * 3 * factorial(2)
= 4 * 3 * 2 * factorial(1)
= 4 * 3 * 2 * 1
= 24
```

The important design questions are:

- Which inputs must be rejected before recursion begins?
- Which input is the base case that stops recursion?
- How does one call make the problem smaller?

Examples:

```js
factorial(0)    // 1
factorial(5)    // 120
factorial(-1)   // throws RangeError
factorial(2.5)  // throws RangeError
```

### `fib`: reuse previously calculated values

The sequence begins:

```text
index:  0  1  2  3  4  5  6
value:  0  1  1  2  3  5  8
```

Therefore `fib(6)` returns `8`. A direct recursive definition branches into two calls,
and those calls repeatedly calculate the same indices. Your implementation must retain
earlier results (memoization) or build the sequence once (iteration), so the amount of
work grows linearly with `n`.

```js
fib(0)   // 0
fib(1)   // 1
fib(6)   // 8
fib(10)  // 55
```

### `deepSum`: each recursive call returns a subtotal

Think of the accumulator as "the sum found so far in the current array." When an element
is another array, its recursive result is a subtotal that must be added to that existing
accumulator.

```text
deepSum([1, [2, [3, 'x']], 4])

outer array:  0 + 1 + subtotal([2, [3, 'x']]) + 4
middle array: 0 + 2 + subtotal([3, 'x'])
inner array:  0 + 3 + 0 (the string is ignored)

result: 10
```

Invalid elements contribute nothing; they do not erase the sum accumulated before them:

```js
deepSum([])                              // 0
deepSum([1, '2', false, null, 3])        // 4
deepSum([1.5, [-2, NaN], Infinity, 4])   // 3.5
deepSum([1, { value: 100 }, [2]])        // 3 (plain object ignored)
```

### `flattenTree`: visit the node before its children

The result contains the **original node objects**, not their IDs and not clones. IDs are
used below only to make the visiting order easy to see.

```js
const tree = {
  id: 'a',
  children: [
    { id: 'b' },
    { id: 'c', children: [{ id: 'd' }] },
  ],
}

const nodes = flattenTree(tree)
nodes.map((node) => node.id) // ['a', 'b', 'c', 'd']
nodes[0] === tree            // true: the original root reference
```

This is **pre-order** traversal:

```text
visit a (push a)
  visit b (push b; it has no children, so return)
  visit c (push c)
    visit d (push d; it has no children, so return)

result order: a, b, c, d
```

A leaf is still included—it simply has no descendants to visit:

```js
const leaf = { id: 'only' }
flattenTree(leaf) // [leaf]
```

The property name is configurable, so traversal must use `childrenKey` rather than always
reading `.children`:

```js
const menu = {
  name: 'File',
  items: [{ name: 'New' }, { name: 'Open' }],
}

flattenTree(menu, 'items').map((node) => node.name)
// ['File', 'New', 'Open']
```

Shared nodes and cycles are different. A shared node may appear in two separate branches
and is included twice. A cycle points back to a node on the current recursive path and
must throw instead of recurring forever.

### `power`: shrink the exponent quickly

The mathematical base case is an exponent of zero:

```js
power(7, 0)   // 1
power(2, 5)   // 32
power(-2, 3)  // -8
power(-2, 4)  // 16
```

To keep recursion depth logarithmic, split the exponent into halves instead of subtracting
one on every call. For an even exponent, calculate the half-power once and square it. For
an odd exponent, account for one additional factor of the base.

```text
2^8 -> use 2^4 -> use 2^2 -> use 2^1

Only a logarithmic number of recursive levels is needed.
```

## Quick examples

```js
factorial(5)                        // 120
fib(10)                             // 55
deepSum([1, [2, [3, 'x']], 4])      // 10  ('x' ignored, not coerced)
power(2, 10)                        // 1024

const tree = {
  id: 'a',
  children: [{ id: 'b' }, { id: 'c', children: [{ id: 'd' }] }],
}
flattenTree(tree).map((n) => n.id)  // ['a', 'b', 'c', 'd']  (pre-order)
```

## What a strong answer looks like

- **Guard clauses first**: validation (`Number.isInteger` + range) and base cases sit at
  the top, so the recursive body only handles the general case.
- `fib` memoizes (a closure-scoped cache) or iterates — and the candidate can explain *why*
  naive double recursion is O(2ⁿ). The suite's `fib(70)` test fails any exponential answer.
- `deepSum` recurses on arrays and adds only `Number.isFinite(x)` values — no `flat()`
  shortcut that hides the recursion, no accidental string coercion, no `NaN`/`Infinity` leak.
- `flattenTree` is "push self, then recurse over children", defaulting the children list to
  `[]` so leaves need no special branch. It **returns the original node references** —
  cloning is wasteful and loses identity; the evaluator flags unnecessary copies.
- `power` validates `exp` (so a negative exp errors instead of recursing forever) and lets
  large results overflow to `Infinity` rather than pretending to guard it.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/10-recursion-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/10-recursion-basics` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
