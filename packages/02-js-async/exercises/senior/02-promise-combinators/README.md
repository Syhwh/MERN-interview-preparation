# 02 — Promise Combinators from Scratch

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: promise coordination, iterables, AggregateError, settlement order vs input order, unhandled rejections

## Statement

Your data-ingestion service fans out to dozens of upstream APIs and recombines the
results. The team keeps reaching for `Promise.all` and getting burned by the details:
results arriving in the wrong order after a refactor to a `Set`, a "wait for the first
healthy replica" helper that rejected on the first *failure* instead of the first
*success*, and a race helper that spammed `unhandledRejection` logs from the losers.

To make the semantics stick, you'll implement the four standard combinators from
scratch. Using `new Promise(...)` as the return vehicle is fine — the four native
combinators themselves (`Promise.all`, `Promise.allSettled`, `Promise.any`,
`Promise.race`) are off-limits inside `src/`.

```js
all(iterable)        // → Promise<values[]>       fail-fast, input order
allSettled(iterable) // → Promise<outcomes[]>     never rejects, input order
any(iterable)        // → Promise<firstValue>     rejects only if ALL reject (AggregateError)
race(iterable)       // → Promise<firstSettled>   first settlement wins, value or reason
```

Every combinator must accept **any** iterable (arrays, `Set`s, generators — anything
with `Symbol.iterator`), and entries may be promises, thenables, or plain values
(coerced with `Promise.resolve` semantics).

## Requirements

1. `all(iterable)` fulfills with an array of values **in input order**, regardless of
   settlement order. It rejects with the **first** rejection reason (fail-fast) —
   without waiting for still-pending entries.
2. `allSettled(iterable)` fulfills with `{ status: 'fulfilled', value }` /
   `{ status: 'rejected', reason }` records in input order. It **never rejects**.
3. `any(iterable)` fulfills with the **first fulfillment** value — even if earlier
   entries rejected first. If **all** entries reject, it rejects with an
   `AggregateError` whose `.errors` is in **input order** (not settlement order) and
   whose message states that all promises were rejected.
4. `race(iterable)` settles exactly like the **first entry to settle** — fulfillment
   or rejection.
5. Empty iterable: `all`/`allSettled` fulfill with `[]`; `any` rejects with an
   `AggregateError` (empty `.errors`); `race` stays **pending forever**.
6. Non-promise entries are treated as `Promise.resolve(entry)` — and even an
   all-synchronous input settles the result **asynchronously** (in a microtask),
   never synchronously.
7. Losers must not leak: after `race`/`all` has settled, a later rejection from
   another entry is ignored **and must not trigger `unhandledRejection`**.

## Edge cases you must handle

- A generator as input (single-shot iterable, no `.length`, no re-iteration)
- A `Set` as input
- Results in input order when settlement order is reversed (slowest entry first in the input)
- `all`: rejects as soon as one entry rejects, while others are still pending
- `any`: `.errors` in input order even when the rejections settle out of order
- `any([])` rejects immediately with `AggregateError`
- `race([])` never settles (verify against a timeout sentinel)
- The same promise appearing twice in the input → two independent result slots
- All-synchronous values still fulfill asynchronously (code after the call runs first)
- `race`: a losing entry that rejects after the winner is ignored, with no unhandled rejection
- A synchronous value beats timer-delayed promises in `race`/`any` (microtask before macrotask)
- Plain thenable entries (`{ then }`) are adopted, not just native promises
- An iterable that throws while being iterated (`Symbol.iterator`/`next` throws) **rejects**
  the returned promise (the `for…of` runs inside the executor), rather than throwing synchronously

## Constraints

- No external libraries. Plain modern JS (ESM).
- `new Promise`, `Promise.resolve`, `Promise.reject`, and `.then/.catch/.finally` are
  allowed; `Promise.all`, `Promise.allSettled`, `Promise.any`, `Promise.race` are not.
- Do not materialize the iterable just to count it (`[...iterable].length` is fine to
  avoid on principle: a single pass must both start work and count entries).
- O(n) work per combinator; no polling.

## Example

```js
const slow = new Promise((res) => setTimeout(() => res('slow'), 30))
const fast = new Promise((res) => setTimeout(() => res('fast'), 10))

await all([slow, fast, 'sync'])   // ['slow', 'fast', 'sync'] — input order
await any([Promise.reject(new Error('down')), fast]) // 'fast'
await race(new Set([slow, fast])) // 'fast'
await allSettled([fast, Promise.reject(new Error('down'))])
// [{ status: 'fulfilled', value: 'fast' }, { status: 'rejected', reason: Error('down') }]
```

## What a senior answer looks like

- One pass over the iterable: capture the index at subscription time (`const i = index++`)
  so out-of-order settlement writes into the right slot — no sorting, no second pass
- Counts **pending** entries down to zero instead of comparing against a precomputed
  length — works for any iterable and naturally handles the empty case
- Knows why the empty-input behaviors differ: `all` of nothing is vacuously true (`[]`),
  `any` of nothing is vacuously false (`AggregateError`), `race` of nothing has no
  winner (forever pending)
- Attaches a rejection handler to *every* entry (that's what `.then(resolve, reject)`
  is), so losing rejections are handled and never surface as `unhandledRejection`
- Relies on the settled promise's resolve/reject being no-ops after first settlement —
  no `isDone` flags for `race`/fail-fast
- Uses `AggregateError(errors, message)` rather than a bespoke error shape

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/02-promise-combinators` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/02-promise-combinators` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
