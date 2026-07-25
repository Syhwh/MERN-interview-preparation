# 04 — Sequential vs Parallel

**Difficulty**: junior · **Time box**: 25 min · **Topics**: async/await, Promise.all, timing, ordering

## Statement

"Run these async jobs" hides a real choice: **one at a time** or **all at once**. They
return the same results in the same order, but the timing is completely different — and so
is the load you put on whatever you are calling.

- Sequential: `await` each task before starting the next. Total time ≈ the **sum** of the
  durations. Use it when each step depends on the previous, or you must not overload a
  downstream service.
- Parallel: start everything at once and wait for all of them with `Promise.all`. Total
  time ≈ the **longest** single duration. Use it when the tasks are independent.

Tasks are **factories** — `() => Promise` — so you control *when* each one starts. (A bare
promise has already started, which is exactly what you do not want for the sequential
case.)

Implement two functions:

- `runSequential(tasks)` — run the factories one at a time, in order.
- `runParallel(tasks)` — start every factory at once.

Both resolve to the results **in input order**.

## Signatures

```js
runSequential(tasks: Array<() => Promise<T>>): Promise<T[]>
runParallel(tasks: Array<() => Promise<T>>): Promise<T[]>
```

## Requirements

1. `runSequential(tasks)` calls the factories one at a time: it awaits each `task()`
   before invoking the next. Resolves to the results in input order.
2. In `runSequential`, a later task must **not** start until the previous one has settled.
3. `runParallel(tasks)` invokes **every** factory before awaiting — all tasks are in flight
   at once. Resolves to the results in input order (not completion order).
4. Both resolve to `[]` for an empty task list.

## Constraints

- No external libraries. Plain modern JS (ESM).
- `tasks` items are factories (`() => Promise`), never bare promises.
- **This is a timing exercise**: a test runs three 100 ms tasks in parallel and asserts it
  finishes in ~100 ms. A `runParallel` that accidentally serializes (~300 ms) will fail —
  that is deliberate, and the point of the exercise.

## Example

```js
// three independent lookups — do them at once
await runParallel([() => fetchA(), () => fetchB(), () => fetchC()])
// ≈ max(A, B, C): all three in flight together

// three dependent/rate-limited steps — do them in order
await runSequential([() => stepA(), () => stepB(), () => stepC()])
// ≈ A + B + C: each starts only after the previous finishes

// both preserve input order:
await runParallel([() => delay(30, 'slow'), () => delay(5, 'fast')]) // ['slow', 'fast']
```

## What NOT to do

- Do **not** use `await` in a loop for `runParallel` — that serializes it and blows the
  timing test. Start them all first (`tasks.map((t) => t())`), then wait.
- Do **not** start every task at once in `runSequential` — the whole point is that the
  next factory is not even called until the previous promise settles.
- Do **not** return results in completion order. `Promise.all` already keeps input order;
  do not sort by who finished first.
- Do **not** pass bare promises around — call the factory when you want the task to start.

## Feeds

**Feeds**: mid/03-series-vs-parallel — adds `mapSeries`, fail-fast semantics, and the
back-pressure tradeoffs in depth.

## Hints

<details>
<summary>Hint 1 — sequential is a for…of with await inside</summary>

```js
const results = []
for (const task of tasks) {
  results.push(await task())
}
return results
```

The `await` pauses the loop, so the next `task()` is not called until this one settles.
</details>

<details>
<summary>Hint 2 — parallel: start first, then wait</summary>

Invoke every factory *before* you await anything. `tasks.map((task) => task())` gives you
an array of already-running promises. Hand that to `Promise.all`, which resolves to the
results in input order.
</details>

<details>
<summary>Hint 3 — why the timing differs</summary>

In the sequential loop only one promise is pending at a time, so the durations add up. In
parallel all promises are pending together, so the total is the longest one. For three
100 ms tasks: ~300 ms sequential, ~100 ms parallel.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/04-sequential-vs-parallel` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/04-sequential-vs-parallel` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
