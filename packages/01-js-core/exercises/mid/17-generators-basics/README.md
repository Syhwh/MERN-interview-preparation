# 17 — Generators Basics

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: generator functions, `yield`, lazy sequences, iterator composition

## Statement

Generators let you describe a sequence *procedurally* and have it consumed *lazily* — you
`yield` values one at a time and the caller decides how many to pull. That makes them the
natural way to write the small sequence combinators every language's standard library
eventually grows: `range`, `zip`, `enumerate`, `chunk`. Here you'll implement those four
as generator functions that work over any iterable.

## Requirements

1. `range(start, end, step = 1)` — yields `start, start + step, …` up to but not including
   `end`. Supports a negative `step` (counts down while `> end`). `step === 0` throws a
   `RangeError`.
2. `zip(...iterables)` — yields arrays pairing up the i-th element of each iterable, and
   **stops at the shortest** input. With no iterables it yields nothing.
3. `enumerate(iterable, start = 0)` — yields `[index, value]` pairs, indices counting up
   from `start`.
4. `chunk(iterable, size)` — yields arrays of consecutive values, each of length `size`
   except possibly the last (which holds the remainder). `size` must be an integer `>= 1`;
   otherwise throw a `RangeError`.

All four are generator functions (return iterators) and must be lazy — they pull from
their sources on demand.

## Edge cases you must handle

- `zip` on uneven-length inputs stops at the shortest; a **single** iterable yields
  1-tuples (`[...zip([1, 2])]` → `[[1], [2]]`); **no** iterables yields nothing.
- Any function over an empty iterable yields nothing (`[...enumerate([])]` → `[]`).
- `chunk`'s last chunk is short when the length isn't a multiple of `size`; a `size`
  larger than the input yields one short chunk.
- `chunk(iterable, 0)` / non-integer / negative / `NaN` size throws a `RangeError`.
- `range` counts down for a negative step; `range(0, 0)` yields nothing; a **fractional**
  `step` is allowed (only `step === 0` throws). `range` yields nothing whenever the start
  is already past `end` in the step's direction (e.g. `range(0, 5, -1)` → `[]`).
- Because these are generators, the `RangeError` guards fire on the **first pull**
  (`gen.next()` / first spread), not before — a generator body doesn't run until iterated.
- These work over any iterable — arrays, strings, `Set`s, other generators — consumed via
  the iteration protocol. Strings iterate by **code point**, so a surrogate-pair emoji is a
  single value (`[...chunk('a😀b', 2)]` → `[['a', '😀'], ['b']]`), never split.
- `enumerate` supports a **negative** `start`; `zip` pairs a lazy/infinite source against a
  short one and stops at the shortest without pre-measuring lengths.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use `function*` / `yield` (and `yield*` where it reads well) — do not build and return
  arrays.
- Consume inputs lazily via the iteration protocol, not by indexing (so strings/`Set`s
  work).

## Example

```js
[...range(0, 5)]              // [0, 1, 2, 3, 4]
[...range(5, 0, -1)]         // [5, 4, 3, 2, 1]
[...zip([1, 2, 3], ['a', 'b'])]      // [[1, 'a'], [2, 'b']]
[...enumerate(['a', 'b'], 1)]        // [[1, 'a'], [2, 'b']]
[...chunk([1, 2, 3, 4, 5], 2)]       // [[1, 2], [3, 4], [5]]
```

## What a strong answer looks like

- Writes each as a `function*` and yields lazily — never materializes an intermediate
  array just to return it.
- `zip` grabs each iterable's iterator once and advances them in lockstep, stopping the
  moment any `next()` reports `done` — it doesn't pre-measure lengths (which would break
  on infinite or one-shot iterables).
- Validates `size`/`step` at the top with a `RangeError`, before yielding anything.
- Iterates sources via `for...of` / the iterator protocol so strings and `Set`s work,
  rather than assuming `.length` and index access.
- Emits the final short `chunk` after the loop instead of dropping it.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/17-generators-basics` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/17-generators-basics` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
