# 03 — Series vs Parallel

**Difficulty**: Mid-Senior · **Time box**: 25 min · **Topics**: async/await, Promise.all, ordering, back-pressure

## Statement

"Run these async jobs" is ambiguous: do you fire them all at once, or one at a time?
The two strategies have different timing, different failure behavior, and different
load on downstream systems. This exercise is about knowing — and controlling — which
one you get.

Implement `runSeries(tasks)`, `runParallel(tasks)`, and `mapSeries(items, asyncFn)`.

## Requirements

1. `runSeries(tasks)` — `tasks` is an array of `() => Promise`. Run them **in order**,
   each starting only after the previous settles. Resolve with the results in input order.
2. `runParallel(tasks)` — start **all** tasks at once. Resolve with the results in input
   order (not completion order).
3. `mapSeries(items, asyncFn)` — call `asyncFn(item, index)` sequentially for each item,
   awaiting each before the next. Resolve with the mapped results in input order.
4. All three resolve to `[]` for empty input.
5. `runSeries` **stops on the first rejection** — later task factories are never invoked.
6. `runParallel` starts everything, then rejects as soon as any task rejects.

## Edge cases you must handle

- Empty input → `[]` (all three).
- A single task.
- Order preserved even when later tasks finish sooner (differing durations).
- `runSeries`: a rejection stops the chain — later tasks are not started.
- `mapSeries`: a rejection stops the walk — later items are not processed.
- `runParallel`: still starts all tasks, but rejects fast on the first rejection.
- None of the three mutate their input array.

## Constraints

- No external libraries. Plain modern JS (ESM).
- `tasks` items are factories (`() => Promise`), never bare promises — that is what makes
  "don't start the next one yet" possible.
- Tests use `vi.useFakeTimers()`.

## Example

```js
await runSeries([() => step1(), () => step2()]) // step2 waits for step1
await runParallel([() => fetchA(), () => fetchB()]) // both in flight at once
await mapSeries(userIds, (id, i) => enrich(id)) // one lookup at a time
```

## What a strong answer looks like

- Series is a `for…of` with `await` inside; understands this serialization is intentional,
  not the await-in-loop anti-pattern.
- Parallel invokes every factory synchronously, then `Promise.all` for order + fail-fast.
- Can explain that `Promise.all` returns results in **input** order despite settling in
  completion order.
- Names the different failure semantics: series stops early; parallel launches everything.
- Reaches for `allSettled` when "run everything even if some fail" is the requirement.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/03-series-vs-parallel` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/03-series-vs-parallel` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
