# Solution — Promise.all vs allSettled

## Approach

- **`allOrNothing`** is `Promise.all(promises)` — it already resolves with values in input
  order and rejects with the first rejection reason. Nothing to add.
- **`collectResults`** awaits `Promise.allSettled(promises)` (which never rejects), then
  loops the settled array once, pushing `value` to `fulfilled` on `status === 'fulfilled'`
  and `reason` to `rejected` otherwise. Order is preserved because `allSettled` returns
  outcomes in input order and we iterate in that order.

## Key decisions & tradeoffs

- **`all` vs `allSettled` is the whole lesson.** `all` is right when a single failure means
  the batch is meaningless (you needed *every* value). `allSettled` is right when each
  outcome matters independently (a dashboard of N widgets where one failing shouldn't blank
  the others).
- **Partition into two arrays** rather than returning the raw settled array: callers usually
  want "the successes" and "the errors" separately, and this hides the `{status}` shape.

## Complexity

O(n) over the inputs for both; `collectResults` allocates the two result arrays. Both wait
as long as the slowest input takes to settle.

## What interviewers probe next

- **"When would you reach for `Promise.any` instead?"** When you want the first *success*
  and don't care about the rest (fastest mirror, first responsive replica); it rejects only
  if *all* reject, with an `AggregateError`.
- **"Does `allSettled` short-circuit?"** No — it always waits for every input. If you need to
  cancel the slow ones, that's an `AbortController` concern layered on top.
- **"Why not `try/catch` in a `for` loop?"** It works but serializes if you `await` inside
  the loop, and re-implements what the combinator already does correctly.
