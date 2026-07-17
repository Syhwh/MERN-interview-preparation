# 20 — Typed Builder Pattern

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: builder pattern, fluent interfaces, `this` return types, immutability, `exactOptionalPropertyTypes`

## Statement

The builder pattern assembles a complex object step by step through a **fluent**
interface. You'll build a `QueryBuilder` whose `select`/`where`/`orderBy`/`limit`
methods each return `this` (so calls chain), and whose `build()` produces a typed,
snapshot `Query` object. The signal is a chainable API that stays type-safe and a
`build()` that returns an independent snapshot rather than a live view of the builder.

```ts
new QueryBuilder()
  .select('id', 'name')
  .where('age', '>', 18)
  .orderBy('name', 'desc')
  .limit(10)
  .build()
```

## Requirements

1. Types: `Operator = '=' | '!=' | '<' | '<=' | '>' | '>='`,
   `Direction = 'asc' | 'desc'`, `Filter = { field: string; op: Operator; value: unknown }`,
   and `Query = { fields: string[]; filters: Filter[]; orderBy?: {...}; limit?: number }`.
2. `class QueryBuilder` with chainable methods (each returns `this`):
   - `select(...fields: string[])` — accumulates projection fields;
   - `where(field, op, value)` — appends a filter;
   - `orderBy(field, direction = 'asc')` — sets the sort;
   - `limit(n)` — sets the row cap.
3. `build(): Query` — returns a **fresh snapshot**: arrays are copied, and `orderBy`
   / `limit` are **omitted** (not set to `undefined`) when never configured.

## Edge cases you must handle

- `orderBy` direction defaults to `'asc'`.
- `select` and `where` accumulate across multiple calls.
- `build()` omits `orderBy`/`limit` keys when they were never set.
- `build()` returns a snapshot: mutating the builder afterward doesn't change an
  already-built query, and mutating a built query doesn't affect the builder.
- An empty builder builds `{ fields: [], filters: [] }`.

## Constraints

- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- Chainable methods must return `this` (so subclasses keep their type through the
  chain), not `QueryBuilder` literally.
- Honour `exactOptionalPropertyTypes`: never assign `undefined` to `orderBy`/`limit`
  — omit the key instead.
- `build()` must not hand out references to the builder's internal arrays/objects.

## Example

```ts
const q = new QueryBuilder().select('id').where('active', '=', true).build()
// { fields: ['id'], filters: [{ field: 'active', op: '=', value: true }] }
'orderBy' in q // false
```

## What a strong answer looks like

- Every mutating method returns `this` (not `QueryBuilder`), so the fluent chain
  survives subclassing.
- `build()` deep-enough-copies the accumulated state (spreads the arrays and filter
  objects) so the returned `Query` is an independent snapshot.
- Optional keys are set **conditionally**, respecting `exactOptionalPropertyTypes` —
  `if (limit !== undefined) query.limit = limit` rather than always assigning.
- Internal state is `#private`; nothing leaks a live reference callers could mutate.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/20-builder-pattern-typed` — your
  implementation (`.test.ts` is behavioural; `.test-d.ts` checks chaining + output shape).
- Tests import from `#ex/mid/20-builder-pattern-typed` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/20-builder-pattern-typed`
  verifies the reference.
