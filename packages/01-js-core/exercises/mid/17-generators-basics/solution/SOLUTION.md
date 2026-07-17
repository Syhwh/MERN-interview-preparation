# Solution notes — Generators Basics

## Approach

Four `function*` combinators, each lazy by construction — the body only advances when the
consumer pulls the next value, and nothing is buffered beyond what a single yield needs.

- **`range`** picks its loop from the sign of `step` and yields on demand. `step === 0` is
  rejected up front (an infinite loop otherwise). `end` is exclusive, matching `Array`
  slicing and Python's `range`.
- **`zip`** grabs each source's iterator **once** (`it[Symbol.iterator]()`), then advances
  them in lockstep. On each round it calls `next()` on all of them; the moment any reports
  `done`, it `return`s. Grabbing iterators once (rather than re-iterating) is what makes it
  correct for one-shot sources like generators, and stopping on the first `done` gives the
  "shortest input" semantics without pre-measuring lengths (which would be impossible for
  infinite or single-use iterables).
- **`enumerate`** is a thin `for...of` that carries a counter, yielding `[index++, value]`.
- **`chunk`** validates `size` first (`Number.isInteger(size) && size >= 1`), buffers into
  an array, yields and resets when the buffer fills, and flushes any trailing partial
  chunk after the loop — that flush is what makes the last chunk short instead of dropped.

All four iterate their inputs through the iteration protocol (`for...of` or the raw
iterator), never by `.length`/index, so strings, `Set`s, and other generators all work.

## Key decisions & tradeoffs

- **`zip`: iterators once, stop on first `done`**: the alternative — comparing lengths —
  can't handle infinite or one-shot iterables and does redundant work. Lockstep `next()`
  is the only correct approach.
- **Validation inside the generator body**: because a generator's body doesn't run until
  the first `next()`, the `RangeError` surfaces on first consumption. If eager validation
  were required, you'd wrap the generator in a plain function that checks, then delegates
  with `yield*`. For this contract, first-pull validation ("before yielding anything")
  is sufficient and simpler.
- **`chunk` yields the live buffer then rebinds** (`buffer = []`) rather than copying —
  safe because we never touch the yielded array again. Reusing the same array *would* be a
  bug (all chunks would alias); rebinding avoids it.
- **`range` supports negative step but not fractional-safety guarantees**: floating-point
  steps can accumulate error over many iterations — worth noting, out of scope here.

## Complexity

- `range`, `enumerate`: O(n) time, O(1) space.
- `zip`: O(shortest × k) time for k iterables, O(k) space per yielded tuple.
- `chunk`: O(n) time, O(size) space for the in-flight buffer.

## What interviewers probe next

- *"How does `zip` stop at the shortest without knowing lengths?"* — It advances all
  iterators each round and returns on the first `done`; lengths are never needed, so it
  works on infinite sources.
- *"Why doesn't the `RangeError` throw when you *call* `chunk`?"* — Generator bodies are
  lazy; nothing runs until the first `next()`. Wrap in a non-generator to validate eagerly.
- *"Could you compose these?"* — Yes: `zip(range(0,n), iterable)` is essentially
  `enumerate`; lazy generators compose into pipelines without intermediate arrays.
- *"`yield*` — when?"* — To delegate to another iterable/generator (flattening), e.g. a
  `flatten` generator does `yield* subIterable`.
