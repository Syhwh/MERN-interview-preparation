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

## Edge cases you must handle

- N loads in one tick → exactly one `batchFn` call with all ids.
- Loads split across two ticks → two `batchFn` calls.
- `batchFn` returning a wrong-length array (or non-array) → all callers of that batch reject.
- `batchFn` rejecting/throwing → all callers of that batch reject.
- Results resolved strictly by index (ids need not be sorted).

## Defined behavior (pinned)

These previously-underspecified cases are part of the contract and are tested:

- **Duplicate ids** in one tick are passed through as-is (**no dedup**); each caller is
  resolved by its own index.
- **Falsy results** (`0`, `null`, `undefined`, `false`) resolve their callers normally —
  only a **length mismatch or non-array** rejects the batch.
- A **synchronous throw** in `batchFn` rejects the whole batch, exactly like an async
  rejection.
- A load issued **while a batch is dispatching** starts a new batch.

## Constraints

- No external libraries. Plain modern JS (ESM). Do not use `dataloader`.
- Batch on a **microtask** (`queueMicrotask` / `Promise.resolve().then`), not `setTimeout`.
- `batchFn` may be sync or async.

## Example

```js
const userLoader = createLoader((ids) => db.users.whereIn('id', ids)) // one query
// In a resolver, called once per node — all coalesced into a single batch:
const [u1, u2, u3] = await Promise.all([userLoader.load(1), userLoader.load(2), userLoader.load(3)])
```

## What a strong answer looks like

- Opens a batch on the first `load` of a tick and flushes it on a `queueMicrotask`.
- Closes the batch (`batch = null`) synchronously inside the microtask before dispatch, so
  a re-entrant load opens a fresh batch.
- Resolves callers strictly by index; treats a length mismatch as a broken contract and
  rejects the whole batch rather than silently handing out `undefined`.
- Normalizes sync/async `batchFn` and routes a batch-level failure to every caller.
- Can contrast microtask vs `setTimeout` batching and name the caching extension.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/08-batch-loader` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/08-batch-loader` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
