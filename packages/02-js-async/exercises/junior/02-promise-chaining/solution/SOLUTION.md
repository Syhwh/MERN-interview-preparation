# Solution notes — chain / firstOrDefault

## Approach

- **`chain`** — `validate(value).then((v) => applyDiscount(v)).then((v) => toReceipt(v))`.
  Each `.then` callback **returns** the next step's promise, so the chain adopts it and
  the value flows through. A rejection from `validate` skips the remaining `.then`s and
  propagates to the caller.
- **`firstOrDefault`** — `promise.catch(() => fallback)`. On fulfillment the value passes
  straight through; on rejection the single `.catch` supplies the fallback, so the
  returned promise always fulfills.

## Key decisions & tradeoffs

- **Flat over nested.** Returning the next promise keeps the chain one level deep. Nesting
  `.then` inside `.then` produces the "pyramid" the whole pattern exists to avoid, and
  makes error handling harder.
- **Return is load-bearing.** Forgetting `return` inside a `.then` callback silently feeds
  `undefined` to the next step — the classic beginner bug the correctness tests catch.
- **One `.catch` covers the chain.** A rejection anywhere flows to the nearest downstream
  `.catch`, so a single handler recovers from any step. `firstOrDefault` is just that idea
  isolated.

## Complexity

- O(n) in the number of steps; each step holds one pending promise at a time.

## What interviewers probe next

- *"Rewrite `chain` with async/await."* — `const v = await validate(value); const d =
  await applyDiscount(v); return toReceipt(d)`. That is exercise 03.
- *"What does `.catch` return on success?"* — The original fulfilled value, untouched —
  `.catch` only intercepts rejections.
- *"Where would you put the `.catch` to retry just one step?"* — Right after that step, so
  the rest of the chain still runs — a more surgical placement than one tail catch.
