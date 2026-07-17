# Solution notes — settleAll / firstSuccessful / allKeyed

## Approach

Each helper leans on the right built-in combinator and adds only the shaping the
caller wants:

- **`settleAll`** — `Promise.allSettled`, then partition into two buckets. Never rejects;
  each bucket keeps input order because `allSettled` results are index-aligned.
- **`firstSuccessful`** — `Promise.any`, which is precisely "first fulfillment wins, and if
  all reject, reject with an `AggregateError`" — including the empty-input case.
- **`allKeyed`** — snapshot `Object.keys`, `Promise.all` the values, then zip keys back to
  resolved values. Fail-fast semantics come from `Promise.all` for free.

## Key decisions & tradeoffs

- **Pick the combinator that already encodes the semantics.** Rebuilding `allSettled` or
  `any` by hand is the senior/from-scratch exercise; here the signal is knowing which one
  maps to the requirement and reaching for it.
- **`allSettled` vs `all` for `settleAll`** — `all` fails fast on the first rejection;
  `settleAll` must report *every* outcome, so `allSettled` is the only correct choice.
- **`Promise.any` vs `Promise.race` for `firstSuccessful`** — `race` settles on the first
  *settlement* (a rejection would win); `any` waits for the first *fulfillment*. That
  distinction is the whole point of the function.
- **`Object.keys` snapshot before mapping** keeps key↔value alignment stable even though
  objects have no ordering guarantees for the caller to rely on.

## Complexity

- All three: O(n) over inputs, plus the underlying combinator's scheduling.

## What interviewers probe next

- *"`Promise.race` vs `Promise.any`?"* — `race` settles on the first to settle (win or
  lose); `any` ignores rejections and waits for the first success.
- *"Why does `allKeyed` fail fast but `settleAll` doesn't?"* — Different contracts:
  `allKeyed` is `Promise.all`-shaped (all-or-nothing), `settleAll` is `allSettled`-shaped.
- *"What is in `AggregateError`?"* — `.errors`, an array of every rejection reason in input
  order; handy for logging why every fallback failed.
