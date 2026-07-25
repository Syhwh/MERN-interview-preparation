# Solution notes — runSequential / runParallel

## Approach

- **`runSequential`** — a `for…of` loop with `await task()` inside, pushing each result.
  The `await` is what serializes it: the next factory is not invoked until the previous
  promise settles.
- **`runParallel`** — `Promise.all(tasks.map((task) => task()))`. The `map` invokes every
  factory synchronously (all start now); `Promise.all` waits for all of them and returns
  the results aligned to input order.

## Key decisions & tradeoffs

- **Factories, not bare promises.** `() => Promise` is what makes "don't start the next one
  yet" expressible. A bare promise has already started, so sequencing would be impossible.
- **`await` in a loop is correct here, not a smell.** Serializing is the whole point of
  `runSequential` — it is only a smell when the tasks are independent and could overlap.
- **`Promise.all` preserves input order** even though tasks settle in completion order —
  the result array is indexed by position, not by who finished first.
- **Timing is the observable difference.** Three 100 ms tasks: ~300 ms sequential vs
  ~100 ms parallel. The suite pins this so a serialized `runParallel` fails loudly.

## Complexity

- Sequential: total time ≈ sum of durations; one promise pending at a time.
- Parallel: total time ≈ longest duration; O(n) promises in flight at once.

## What interviewers probe next

- *"What if one task rejects?"* — `Promise.all` fails fast on the first rejection; the
  sequential loop stops at the failing await. That fail-fast detail is mid/03.
- *"How would you cap it at k in flight?"* — A sliding-window limiter — neither all-at-once
  nor one-at-a-time. A later exercise.
- *"When would you deliberately serialize?"* — Rate limits, dependent steps, or bounding
  memory/connection use downstream.
