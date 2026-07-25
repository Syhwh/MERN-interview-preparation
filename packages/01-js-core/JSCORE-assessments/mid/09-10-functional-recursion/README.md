# Assessment 09–10 — Functional Recursion

**Time box:** 60 minutes  
**Topics:** higher-order functions, closures, rest parameters, left-to-right data flow,
memoization, recursive accumulation, tree traversal, reference identity, cycle detection,
runtime validation, and TypeScript narrowing

## Assessment rules

- Complete the assessment independently in `src/index.ts`.
- Do not import implementations from exercises 09 or 10.
- Do not modify evaluator-owned tests.
- No external libraries.
- You may use this README, MDN, and the TypeScript documentation.
- AI implementation assistance is not allowed during the assessment. Contract
  clarification is allowed and does not count as a hint; implementation guidance does.
- You may run tests and TypeScript checking as often as needed.
- Record your start time, finish time, and every implementation hint requested.

## Deliverable

Implement all three exported functions in `src/index.ts`. When finished, report:

1. Start and finish times.
2. Tests and typecheck results.
3. Hints requested, or `none`.
4. A short explanation of where closure state lives and how circular references are
   distinguished from shared references.
5. The words `assessment complete`.

## Programming, not mathematics

No unstated mathematical knowledge is required.

In this assessment, a **finite number** means a JavaScript value for which both of these
facts are true:

```ts
typeof value === 'number'
Number.isFinite(value)
```

Therefore decimals and negative numbers are accepted. `NaN`, `Infinity`, `-Infinity`,
numeric strings, and other non-number values are ignored by Task 2.

**Pre-order traversal** means: visit the current node first, then visit each child subtree
from left to right.

## Task 1 — `createCachedPipeline`

Implement:

```ts
export function createCachedPipeline(
  ...steps: Array<(value: any) => any>
): (input: any) => any
```

The function combines left-to-right transformation with a private input cache.

### Contract

1. Calling `createCachedPipeline` returns a new function; it does not execute any step yet.
2. On a cache miss, pass the input to the first step, pass that result to the second step,
   and continue left to right. Return the final result.
3. With no steps, the returned function is an identity function: it returns its input
   unchanged.
4. Cache the final successful result by the original input using normal `Map` key
   semantics.
5. A cache hit returns the cached result without executing any step again.
6. Cache all successful result values, including `undefined`, `false`, `0`, `NaN`, and
   object references.
7. Object inputs are compared by reference identity. Two different objects with the same
   contents are different cache keys.
8. If a step throws, propagate the error and do not cache that attempt. A later call with
   the same input retries the pipeline.
9. Every factory call owns an independent cache.

### Example

```ts
const process = createCachedPipeline(
  (value: number) => value + 1,
  (value: number) => `value:${value}`,
)

process(4) // 'value:5'
process(4) // 'value:5' from cache
```

## Task 2 — `reduceNestedNumbers`

Implement:

```ts
export function reduceNestedNumbers<R>(
  nested: unknown[],
  reducer: (accumulator: R, value: number) => R,
  initial: R,
): R
```

This generalizes a nested sum: callers decide how each valid number changes the
accumulator.

### Contract

1. Recursively visit arrays only, from left to right and depth first.
2. Call `reducer` exactly once for each finite number, threading its returned accumulator
   into the next call.
3. Ignore non-numbers, `NaN`, infinities, plain objects, non-array iterables, and array
   holes. Never coerce values.
4. If there are no finite numbers, return the exact `initial` value.
5. Do not mutate the nested input. The reducer owns any mutation it performs on its own
   accumulator.
6. If an array points back to an array already on the current recursive path, throw a
   `TypeError` whose message contains `circular`.
7. The same nested array may appear in separate sibling positions. That is sharing, not a
   cycle; visit it once per occurrence.

### Example

```ts
reduceNestedNumbers(
  [1, [2, 'ignored', [3]], Infinity],
  (total, value) => total + value,
  0,
) // 6

reduceNestedNumbers(
  [1, [2, 3]],
  (text, value) => `${text}${value}`,
  '',
) // '123'
```

## Task 3 — `collectTreeWhere`

Implement:

```ts
export type AssessmentTreeNode = Record<string, any>

export function collectTreeWhere(
  node: AssessmentTreeNode,
  predicate: (node: AssessmentTreeNode) => unknown,
  childrenKey?: string,
): AssessmentTreeNode[]
```

Return original node references that satisfy a predicate while traversing the entire tree.

### Contract

1. Traverse in pre-order: current node, then child subtrees from left to right.
2. Call `predicate` exactly once per visited occurrence. Include the node when the result
   is truthy. A false result excludes that node but does not exclude its descendants.
3. Return original node references, not IDs or clones.
4. `childrenKey` defaults to `'children'` and is used at every depth.
5. Only an own `childrenKey` property is read. Inherited children are ignored.
6. A missing key, `undefined`, `null`, or an empty array means the node is a leaf.
7. Any other non-array children value is malformed and throws `TypeError`.
8. A node already on the current recursive path is circular and throws a `TypeError` whose
   message contains `circular`.
9. A shared node in separate branches is valid. Visit and test it once per occurrence.
10. Do not mutate the tree.
11. Build the shared output incrementally. Do not spread an entire recursively returned
    subtree into `Array.prototype.push`; the assessment includes a very wide tree.

### Example

```ts
const tree = {
  id: 'root',
  children: [
    { id: 'keep-1', keep: true },
    { id: 'group', children: [{ id: 'keep-2', keep: true }] },
  ],
}

collectTreeWhere(tree, (node) => node.keep).map((node) => node.id)
// ['keep-1', 'keep-2']
```

## Evaluation

- **Correctness and edge cases — 45%**
- **JavaScript/TypeScript understanding — 20%**
- **State ownership and reference-identity reasoning — 15%**
- **Complexity and avoidance of repeated work — 10%**
- **Clarity and explanation — 10%**

The final verdict is based on both observable behavior and your explanation. Passing tests
is necessary but does not by itself prove independent mastery.

## Run

From the repository root:

```bash
./node_modules/.bin/vitest run packages/01-js-core/JSCORE-assessments/mid/09-10-functional-recursion --maxWorkers=1 --no-file-parallelism
./node_modules/.bin/tsc --noEmit -p packages/01-js-core/JSCORE-assessments/mid/09-10-functional-recursion/tsconfig.json
```
