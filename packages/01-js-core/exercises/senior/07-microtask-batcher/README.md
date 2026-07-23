# 07 — Microtask Batcher

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: microtasks vs macrotasks, promise plumbing, batching/coalescing, error semantics

## Statement

A screen render fires dozens of independent `getUser(id)` calls — one per component —
and each one becomes its own HTTP request. The backend offers a bulk endpoint
(`POST /users/bulk` with an array of ids), so what you actually want is the
DataLoader pattern: every lookup requested during the same synchronous tick is
**coalesced into one bulk call**, while each call site still gets back a promise for
*its own* result.

Implement `createBatcher(processBatch)`, where `processBatch(items)` receives the
batched items in add-order and returns (or resolves to) an array with **one result
per item, in the same order**.

```js
const batcher = createBatcher(async (ids) => fetchUsersBulk(ids))

// Same tick — one processBatch(['u1', 'u2']) call, two independent promises:
const alice = batcher.add('u1')
const bob = batcher.add('u2')
```

The batch boundary is the **microtask queue**: the first `add()` of a tick schedules
processing with `queueMicrotask` (or `Promise.resolve().then`), so everything added
before the stack unwinds joins the batch. `setTimeout` is forbidden — a macrotask
would let paints and I/O events slip in between, defeating the point.

## Requirements

1. `createBatcher(processBatch)` returns `{ add, flush }`. `processBatch` may return
   its results array synchronously or as a promise.
2. `add(item)` returns a promise that settles with **that item's own result**,
   matched by index: item `i` of the batch resolves with `results[i]`.
3. **Same-tick coalescing**: all `add()` calls made in the same synchronous tick
   produce exactly ONE `processBatch` call receiving all items in add-order.
   Scheduling must use the microtask queue — no timers.
4. **Batch boundaries**: `add()` calls from different ticks produce different
   batches; `add()` calls made *while* an async batch is still processing join the
   **next** batch, never the in-flight one.
5. **Error semantics**: if `processBatch` throws synchronously or rejects, **every**
   promise of that batch rejects with that same error. The batcher recovers — later
   batches process normally.
6. **Contract enforcement**: if `processBatch` returns a non-array, or an array whose
   length differs from the batch's item count, every promise of that batch rejects
   with a descriptive `Error` (saying what came back vs. what was expected).
7. `flush()` forces immediate, synchronous dispatch of the pending batch and returns
   that batch's completion promise — it resolves once the batch has fully settled
   (per-item outcomes are still delivered through each `add()` promise). With
   nothing pending it resolves without calling `processBatch`. A flushed batch must
   not be processed again when its originally scheduled microtask fires.

## Edge cases you must handle

- A single `add()` → `processBatch` called once with a one-item array
- `add()` while an async batch is mid-flight → lands in the next batch (two `processBatch` calls, correct results for both)
- Rejection rejects every promise of that batch with the *same* error object
- Synchronous throw inside `processBatch` behaves like a rejection
- An error batch followed by a working batch — the batcher recovers
- Wrong-length results array → descriptive rejection for the whole batch
- Non-array result → descriptive rejection for the whole batch
- `flush()` with an empty queue resolves and never calls `processBatch`
- `flush()` then the scheduled microtask → the batch is processed exactly once
- A reentrant `add()` *inside* `processBatch` lands in a later batch (no infinite loop, no lost item)

## Constraints

- **No `setTimeout` / `setInterval`** — batch scheduling must use the microtask queue
  (`queueMicrotask` or `Promise.resolve().then`).
- No external libraries. Plain modern JS (ESM).
- No unhandled rejections: an error batch whose callers `catch` via their `add()`
  promises must not leak a rejection anywhere else (including `flush()`'s promise).
- Tests use plain `async/await` ordering — no fake timers.

## Example

```js
const batcher = createBatcher(async (ids) => {
  const users = await fetchUsersBulk(ids)   // one HTTP call
  return ids.map((id) => users[id])
})

// Render tick: 3 components, 1 request
const [a, b, c] = await Promise.all([
  batcher.add('u1'),
  batcher.add('u2'),
  batcher.add('u3'),
])

await Promise.resolve()      // new tick →
batcher.add('u4')            // ...starts a second batch

batcher.flush()              // don't wait for the microtask — send it now
```

## What a senior answer looks like

- One `pending` batch object (`items` + per-caller resolve/reject pairs) created by
  the first `add()` of a tick, which is also what schedules the single microtask —
  no flags that drift out of sync with the queue
- Clears `pending` **before** invoking `processBatch`, which is precisely what makes
  mid-flight and reentrant `add()` calls open a fresh batch instead of mutating one
  that is already being processed
- A dispatch guard shared by `flush()` and the scheduled microtask, so racing them
  processes the batch exactly once and both get the same completion promise
- Validates the results array *inside* the same try/catch as the invocation — one
  rejection path, every caller settled exactly once, no promise left hanging
- Can explain *why* the microtask queue is the right boundary (batches everything
  from the current stack without yielding to rendering/I/O, which `setTimeout`
  would)

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/07-microtask-batcher` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/07-microtask-batcher` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
