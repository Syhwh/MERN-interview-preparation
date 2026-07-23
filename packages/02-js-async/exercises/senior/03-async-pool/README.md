# 03 — Async Pool (bounded concurrency)

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: concurrency control, lazy iteration, backpressure, fail-fast semantics, input validation

## Statement

Your migration script hits a third-party API for every row in a 2M-row export. Naive
`Promise.all(rows.map(callApi))` opens two million sockets; `for…of` with `await`
does one at a time and takes a week. The middle ground everyone reinvents — badly —
is a **worker pool**: at most `limit` calls in flight, and the moment one finishes,
the next one starts. The bad reinventions process in *waves* (chunk the array, `all`
each chunk — one slow item stalls its whole wave) or *eagerly map the entire input*
(2M promises materialized up front, defeating the point).

Implement `asyncPool(limit, items, worker)` that returns a promise of all results in
**input order**, plus a non-failing variant `asyncPoolSettled`.

```js
const results = await asyncPool(5, userIds, (id, index) => fetchUser(id))
const outcomes = await asyncPoolSettled(5, userIds, (id, index) => fetchUser(id))
```

## Requirements

1. `asyncPool(limit, items, worker)` resolves with results in **input order**,
   regardless of completion order. `worker(item, index)` receives the item and its
   0-based input index and may return a promise or a plain value.
2. **Bounded concurrency**: at most `limit` workers are in flight at any moment.
3. **No waves**: a new worker starts as soon as *any* slot frees — with `limit: 2`,
   the 3rd item starts when the *first* of the two in-flight workers finishes, not
   when both have.
4. **Lazy consumption**: `items` may be any sync iterable and must be pulled one
   element at a time, only when a slot is free. With a generator source, the (n+1)th
   `yield` must not have executed while n items are in flight at the limit.
5. **Fail-fast**: the first rejection (or synchronous throw from `worker`) rejects
   the pool immediately — pending results are discarded, and **no new workers start**
   after the failure. In-flight workers can't be cancelled, but their later
   rejections must not surface as unhandled.
6. `limit` must be a positive integer; otherwise throw a **synchronous** `TypeError`
   (not a rejected promise — this is a programmer error, not an operational one).
7. `limit >= number of items` → everything runs concurrently, results still in order.
8. `asyncPoolSettled(limit, items, worker)` has the same bounded/lazy/ordered
   behavior but **never rejects**: it resolves with `allSettled`-style records
   (`{status:'fulfilled', value}` / `{status:'rejected', reason}`) in input order,
   and a failure does not stop consumption.

## Edge cases you must handle

- Empty `items` → resolves `[]` (no worker ever invoked)
- `limit: 1` → strict serial execution: each worker starts only after the previous one fully settled
- A generator source is consumed lazily — pulls happen exactly when slots free, never ahead
- Concurrency high-water mark: with more items than `limit`, in-flight count never exceeds `limit`
- The 3rd item starts after the FIRST in-flight worker finishes (slot reuse, not waves)
- First rejection rejects the pool while other workers are still in flight; workers that were never started stay unstarted
- Worker rejecting on the **last** item still rejects the pool
- A worker that throws **synchronously** behaves like a rejection
- `limit: 0`, negative, fractional, or non-numeric → synchronous `TypeError`
- `asyncPoolSettled` records failures and keeps going, still bounded
- A worker returning a plain thenable (`{ then }`) is coerced like a promise
- The input iterable is **never mutated** — it is only pulled through its iterator

## Constraints

- No external libraries. Plain modern JS (ESM).
- Do not materialize the input (`[...items]`, `Array.from(items)`) — laziness is the point.
- No timers, no polling — progress is driven purely by worker settlement.
- O(1) bookkeeping per item beyond the results array.

## Example

```js
function* ids() { let i = 0; while (i < 1000) yield i++ }   // lazy source

const results = await asyncPool(3, ids(), async (id) => {
  const res = await fetch(`/api/items/${id}`)
  return res.json()
})
// results[i] corresponds to the i-th yielded id — always, regardless of timing.

await asyncPool(0, [], x => x)   // → throws TypeError synchronously
```

## What a senior answer looks like

- A single `launch()` loop shared by start and slot-free paths: pull from the
  iterator while `active < limit`, and call `launch()` again whenever a worker
  settles — refill happens per-slot, never in waves
- Holds the **iterator**, not the items: `items[Symbol.iterator]()` pulled with
  `.next()` on demand — memory stays O(limit) + O(results)
- Wraps the `worker(...)` call in `try/catch` → `Promise.resolve(...)` so sync
  throws and async rejections take the same failure path
- Completion detected by `iteratorDone && active === 0` — no counting against a
  length that lazy iterables don't have
- A `failed` flag stops the pull loop after the first rejection; in-flight rejections
  after that hit an already-settled promise and are still handled (no
  `unhandledRejection` spam)
- Validates `limit` with `Number.isInteger(limit) && limit > 0` and throws
  synchronously — a misuse bug should explode at the call site, not inside a
  far-away `await`

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/03-async-pool` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/03-async-pool` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
