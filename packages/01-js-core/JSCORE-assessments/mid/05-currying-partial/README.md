# Assessment 05 — Argument Binding & Explicit Curry

**Time box:** 30 minutes  
**Topics:** higher-order functions, closures, rest/spread, argument ordering, recursive
collectors, reusable branches, and explicit invocation thresholds

## Rules

- Do not import the exercise 05 implementation or reference solution.
- Do not modify evaluator-owned tests.
- No external libraries.
- You may run tests and TypeScript checking as often as needed.
- Contract questions do not count as hints; implementation guidance does.

## Task 1 — `bindAround`

Implement:

```ts
export function bindAround<F extends (...args: any[]) => any>(
  fn: F,
  left: readonly any[],
  right: readonly any[],
): (
  this: ThisParameterType<F>,
  ...later: any[]
) => ReturnType<F>
```

Contract:

1. Return a reusable wrapper; do not invoke `fn` while creating it.
2. When called, invoke `fn` with left arguments first, later arguments second, and right
   arguments last.
3. Forward the wrapper call-site `this` value to `fn`.
4. Preserve all values and argument order, including `undefined`.
5. Empty left, later, or right groups are valid.
6. Repeated wrapper calls invoke `fn` again with the new later arguments; no result cache.
7. Do not mutate the left or right arrays.

Example:

```ts
const join = (...values: string[]) => values.join('|')
const wrapped = bindAround(join, ['left'], ['right'])

wrapped('middle') // 'left|middle|right'
```

## Task 2 — `curryN`

Implement:

```ts
export function curryN<F extends (...args: any[]) => any>(
  requiredCount: number,
  fn: F,
): any
```

Contract:

1. `requiredCount` must be a non-negative integer; otherwise throw `RangeError`.
2. `requiredCount`, not `fn.length`, determines when `fn` is invoked.
3. When `requiredCount === 0`, invoke `fn` immediately and return its value.
4. Otherwise return a collector that accepts arguments in any grouping.
5. Before enough arguments exist, return another collector remembering everything
   collected so far.
6. Once the collected count is **at least** `requiredCount`, invoke `fn` with every
   collected argument spread positionally. Extra arguments are forwarded.
7. Intermediate collectors are reusable. Reusing or branching from one must not mutate
   shared argument state.
8. Separate `curryN` calls are independent.
9. An empty collector call is allowed and simply continues waiting without losing state.

Examples:

```ts
const list = (...values: number[]) => values
const curried = curryN(3, list)

curried(1)(2)(3)       // [1, 2, 3]
curried(1, 2)(3, 4)    // [1, 2, 3, 4]
```

## Run

From the repository root:

```bash
./node_modules/.bin/vitest run packages/01-js-core/JSCORE-assessments/mid/05-currying-partial --maxWorkers=1 --no-file-parallelism
./node_modules/.bin/tsc --noEmit -p packages/01-js-core/JSCORE-assessments/mid/05-currying-partial/tsconfig.json
```

When finished, report your start and finish times and say `assessment complete`.
