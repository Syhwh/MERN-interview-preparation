# 07 — Promise.all vs allSettled

**Difficulty**: junior · **Time box**: 20 min · **Topics**: `Promise.all`, `Promise.allSettled`, partial failure

**Feeds**: `mid/05-promise-all-basics` (all/allSettled/any together, with more edge cases).

## Statement

Two ways to combine a list of promises, for two different needs. **All-or-nothing**: you
need every result and any failure should abort. **Collect-everything**: you want every
outcome, successes and failures alike, and one bad apple must not sink the batch. Implement
both in `src/index.js` (or delete `// @unsolved` from `src/index.ts` for TypeScript).

## Requirements

- **`allOrNothing(promises)`** — resolve with an array of every value **in input order**, or
  reject as soon as **any** input rejects, with that first rejection reason. Empty input →
  `[]`. Plain (non-promise) values are allowed in the array.
- **`collectResults(promises)`** — wait for **every** input to settle and **never reject**.
  Resolve with `{ fulfilled, rejected }`: `fulfilled` is the resolved values (input order),
  `rejected` is the rejection reasons (input order). Empty input → `{ fulfilled: [], rejected: [] }`.

## Constraints

- Use the built-in promise combinators — do not hand-roll a counter loop.
- `collectResults` must not reject, ever, even if all inputs reject.
- Preserve input order on both sides. Plain modern JS (ESM), no external libraries.

## Example

```js
await allOrNothing([Promise.resolve(1), Promise.resolve(2)])   // → [1, 2]
await allOrNothing([Promise.resolve(1), Promise.reject('x')])  // → rejects with 'x'
await allOrNothing([])                                         // → []

await collectResults([Promise.resolve('a'), Promise.reject('e'), Promise.resolve('b')])
// → { fulfilled: ['a', 'b'], rejected: ['e'] }

await collectResults([Promise.reject('e1'), Promise.reject('e2')])
// → { fulfilled: [], rejected: ['e1', 'e2'] }   (still resolves — never throws)
```

## What NOT to do

- Don't use `Promise.all` for `collectResults` — it rejects on the first failure, losing the
  other outcomes. That's the whole reason `allSettled` exists.
- Don't `try/catch` each promise by hand in a loop — the combinators do this for you.
- Don't reorder results by completion time; the contract is *input* order.

<details>
<summary>Hint 1 — all-or-nothing</summary>

`Promise.all(promises)` already resolves with values in input order and rejects on the first
rejection. `allOrNothing` is a one-liner.
</details>

<details>
<summary>Hint 2 — collect everything</summary>

`Promise.allSettled(promises)` resolves (never rejects) with an array of
`{ status: 'fulfilled', value }` or `{ status: 'rejected', reason }`.
</details>

<details>
<summary>Hint 3 — partitioning</summary>

Loop the settled array once; push `value` to `fulfilled` when `status === 'fulfilled'`, else
push `reason` to `rejected`.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/07-promise-all-settled` — your work.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/07-promise-all-settled`.

## Solve in JavaScript or TypeScript

Delete the `// @unsolved` line from the file you pick (`src/index.js` or `src/index.ts`).
See CONVENTIONS.md.
