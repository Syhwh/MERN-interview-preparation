# Solution notes — runSeries / runParallel / mapSeries

## Approach

- **`runSeries`** — a `for…of` with `await task()` inside. Sequential falls out of the
  loop: the next factory is not even invoked until the previous promise settles, so a
  rejection short-circuits the loop and later tasks never start.
- **`runParallel`** — `Promise.all(tasks.map((t) => t()))`. Mapping invokes every factory
  synchronously (all start now); `Promise.all` realigns results to input order and rejects
  on the first rejection.
- **`mapSeries`** — the sequential loop again, threading a 0-based `index` into `asyncFn`.

## Key decisions & tradeoffs

- **Series vs parallel is a factory-timing question.** Tasks are `() => Promise`, not bare
  promises — that is what makes "don't start the next one yet" expressible. A bare promise
  has already started.
- **`await` in the loop is correct here, not a smell.** The rubric flags await-in-loop only
  when parallelism is *safe*; series explicitly wants back-pressure, so serializing is the
  point.
- **`Promise.all` preserves input order** even though it settles in completion order — the
  result array is indexed by position, not by who finished first. Worth stating out loud.
- **Failure semantics differ on purpose.** Series stops early (fewer side effects on error);
  parallel has already launched everything and just surfaces the first rejection.

## Complexity

- Series/`mapSeries`: total time ≈ sum of durations; O(n) awaits.
- Parallel: total time ≈ max duration; O(n) promises in flight.

## What interviewers probe next

- *"How would you cap parallelism at k?"* — That is the async-pool / limiter exercise: a
  sliding window of at most k in-flight tasks.
- *"`Promise.all` vs `Promise.allSettled` for parallel?"* — `all` fails fast on the first
  rejection; `allSettled` runs everything to completion and reports per-item outcomes.
- *"Does parallel keep going after the first rejection?"* — The other promises keep running;
  `Promise.all` just ignores them. Nothing is cancelled.
