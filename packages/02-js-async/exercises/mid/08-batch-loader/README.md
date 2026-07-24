# 08 — Batch Loader

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: microtask batching, DataLoader pattern, index alignment

## Statement

A GraphQL resolver fires `load(id)` once per node it renders — hundreds of tiny calls,
each of which *could* be its own database round-trip. The N+1 fix is to coalesce every
`load` made in the same tick into a single `batchFn([...ids])` call. This is the core of
Facebook's DataLoader.

Implement `createLoader(batchFn)`.

## Requirements

1. `createLoader(batchFn)` returns an object with a `.load(id)` method returning a promise.
2. All `.load` calls made in the **same tick** are collected and passed **once** to
   `batchFn(ids)`, scheduled on a **microtask**.
3. `batchFn(ids)` returns (or resolves to) an array of results, one per id **by index**.
   Each caller is resolved with `results[index]`.
4. Loads made in **separate ticks** form **separate batches** (one `batchFn` call each).
5. If `batchFn` returns an array of the wrong length (or a non-array), **every** caller in
   that batch rejects.
6. If `batchFn` rejects (or throws), **every** caller in that batch rejects with that error.

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- **Duplicate ids** in one tick are passed through as-is (**no dedup**); each caller is
  resolved by its own index.
- A load issued **while a batch is dispatching** starts a new batch.

## Constraints

- No external libraries. Plain modern JS (ESM). Do not use `dataloader`.
- Batch on a **microtask**, not `setTimeout`.
- `batchFn` may be sync or async.

## Example

```js
const userLoader = createLoader((ids) => db.users.whereIn('id', ids)) // one query
// In a resolver, called once per node — all coalesced into a single batch:
const [u1, u2, u3] = await Promise.all([userLoader.load(1), userLoader.load(2), userLoader.load(3)])
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/08-batch-loader` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/08-batch-loader` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
