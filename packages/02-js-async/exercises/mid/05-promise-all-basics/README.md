# 05 — Promise Combinators, Applied

**Difficulty**: Mid-Senior · **Time box**: 25 min · **Topics**: allSettled, any, all, AggregateError, data shaping

## Statement

The standard promise combinators each answer a different question: "wait for all",
"wait for all outcomes", "give me the first winner". Real code rarely wants the raw
output — it wants it partitioned, keyed, or reduced to the one value that matters.
This exercise is about choosing the right combinator and shaping its result.

Implement `settleAll(promises)`, `firstSuccessful(promises)`, and `allKeyed(obj)`.

## Requirements

1. `settleAll(promises)` resolves (never rejects) with `{ fulfilled, rejected }`, where
   `fulfilled` holds the values and `rejected` holds the reasons — each bucket in input
   order.
2. `firstSuccessful(promises)` resolves with the first input that **fulfills**. If every
   input rejects, it rejects with an `AggregateError` carrying all reasons.
3. `allKeyed(obj)` takes an object whose values are promises (or plain values) and
   resolves to an object of the resolved values, preserving keys. It fails fast if any
   value rejects.

## Edge cases you must handle

- `settleAll([])` → `{ fulfilled: [], rejected: [] }`; all-reject still resolves.
- `settleAll` keeps each bucket in **input order**, not settle order.
- `firstSuccessful` where **all** reject → `AggregateError` (including empty input), reasons in
  input order.
- `firstSuccessful` returns the **earliest-fulfilling** input by time; a rejection that settles
  first does **not** win (it is `any`, not `race`).
- `allKeyed({})` → `{}`; binds each key to its own value regardless of settle order; fails fast
  on the first rejection.
- Mixed inputs: plain (non-promise) values alongside promises.
- Inputs are not mutated (`settleAll` array, `allKeyed` source object).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Reach for the built-in combinators (`Promise.allSettled` / `any` / `all`) — this is a
  usage exercise, not a from-scratch reimplementation.

## Example

```js
const { fulfilled, rejected } = await settleAll(userIds.map(fetchUser))
const cheapest = await firstSuccessful(providers.map((p) => p.quote()))
const page = await allKeyed({ user: fetchUser(1), posts: fetchPosts(1) })
// page → { user, posts }
```

## What a strong answer looks like

- Maps each requirement to the correct combinator: `allSettled` → partition, `any` →
  first success, `all` → keyed all-or-nothing.
- Knows `Promise.any` (not `race`) gives first *fulfillment* and the `AggregateError` on
  total failure, and that `race` would let a rejection win.
- Keeps `settleAll`'s buckets in input order via index-aligned `allSettled` results.
- Snapshots `Object.keys` before mapping so keys and values stay aligned in `allKeyed`.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/05-promise-all-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/05-promise-all-basics` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
