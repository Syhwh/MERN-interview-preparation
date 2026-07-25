# Assessment 01–03 — Category Summary

**Status:** Completed  
**Scope:** Array transforms, object safety, and string utilities  
**Topics:** grouping, immutability, safe object construction, whitespace normalization,
length budgeting, validation, complexity, and boundary testing

## Purpose

This transfer assessment checks whether concepts from the following exercises can be
combined in a new problem:

- `01-array-transforms`
- `02-object-utils`
- `03-string-toolkit`

It samples important concepts from those exercises; it is not a comprehensive retest of
every function or edge case in all three.

## Task

Implement:

```ts
export type Article = Readonly<{
  category: string
  title: string
}>

export type CategorySummary = {
  count: number
  titles: string[]
}

export function summarizeByCategory(
  articles: readonly Article[],
  maxTitleLength: number,
): Record<string, CategorySummary>
```

## Contract

1. `maxTitleLength` must be a non-negative integer; otherwise throw `RangeError`.
2. Normalize each title by trimming surrounding whitespace and collapsing every
   whitespace run, including tabs and newlines, to one space.
3. If a normalized title exceeds `maxTitleLength`, truncate it using `'…'`, including the
   ellipsis in the limit.
4. A title must never exceed `maxTitleLength`. A zero limit produces `''`.
5. Group articles by their exact, unnormalized category.
6. Each summary contains the category count and titles in input order.
7. Categories such as `'constructor'`, `'toString'`, and `'__proto__'` must become safe
   own enumerable properties.
8. The result must retain `Object.prototype` as its prototype.
9. Do not mutate the input array or its articles.
10. Empty input returns `{}`.

## Example

```ts
const articles: readonly Article[] = [
  { category: 'news', title: '  Hello   World  ' },
  { category: 'tutorial', title: 'TypeScript Basics' },
  { category: 'news', title: 'Local\tUpdates\nToday' },
]

summarizeByCategory(articles, 50)
// {
//   news: {
//     count: 2,
//     titles: ['Hello World', 'Local Updates Today'],
//   },
//   tutorial: {
//     count: 1,
//     titles: ['TypeScript Basics'],
//   },
// }
```

## Files

- Implementation: `packages/01-js-core/JSCORE-assessments/mid/01-02-03/assessment.ts`
- Student tests: `packages/01-js-core/JSCORE-assessments/mid/01-02-03/assessment.test.ts`
- Evaluator tests: `packages/01-js-core/JSCORE-assessments/mid/01-02-03/evaluator.test.ts`

## Run

From the repository root:

```bash
./node_modules/.bin/vitest run packages/01-js-core/JSCORE-assessments/mid/01-02-03 --maxWorkers=1 --no-file-parallelism
```

For strict type checking of the implementation:

```bash
cd packages/01-js-core
../../node_modules/.bin/tsc --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --skipLibCheck --types node assessment/01-02-03/assessment.ts
```

## Recorded evaluation

- Student tests: 6 passed
- Evaluator tests: 4 passed
- Combined tests: 10 passed
- Strict TypeScript checking: passed
- Final implementation verdict: pass
- Mastery conclusion: strong evidence of learning, with independent mastery requiring a
  later no-guidance transfer check because the first review exposed an exact-boundary bug
  and quadratic array copying.

## Complexity target

- Time: `O(total input text + output size)`
- Additional space: `O(output size)`
