# 06 — Lazy Iterables

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: generators, iterator protocol, lazy evaluation, early termination, resource cleanup

## Statement

Your data pipeline consumes sources that don't fit the array model: paginated API
cursors, log streams, and mathematically infinite sequences. `array.map().filter()`
allocates a full intermediate array per stage and simply cannot start from an
infinite or streaming source. You need the same fluent chaining — evaluated
**lazily**, one element at a time, only when something actually consumes the chain.

Implement two exports:

```js
range(start, end?, step?)   // iterable of numbers; INFINITE when end is omitted
seq(iterable)               // chainable lazy wrapper over ANY iterable
```

The wrapper returned by `seq` exposes lazy stages — `.map(fn)`, `.filter(fn)`,
`.take(n)`, `.drop(n)`, `.flatMap(fn)` — each returning a new wrapper, and eager
consumers — `.toArray()`, `.reduce(fn, init?)`, `.first()`. The wrapper itself is
iterable, so it works in `for...of` and with spread.

Laziness is the core requirement, and it has a sharp edge most implementations miss:
**early termination must propagate**. When `.take(2)` stops pulling, or `.first()`
returns, the source generator's `finally` blocks must run — that's how real streams
release file handles and abort in-flight requests.

## Requirements

1. `seq(iterable)` accepts any iterable (arrays, Sets, generators, `range(...)`).
   The wrapper is itself iterable: `for...of` and `[...wrapper]` work.
2. **Nothing executes until consumption.** Building a chain of stages calls none of
   the provided callbacks; consumption pulls one element at a time through the whole
   chain — `seq(range(0)).map(f).take(3).toArray()` calls `f` exactly 3 times and
   terminates despite the infinite source.
3. `range(start, end?, step = 1)` yields `start` inclusive to `end` exclusive.
   With `end` omitted it is infinite, in the direction of `step` (negative steps
   count down). A zero or non-finite `step` throws `RangeError` **eagerly** (at call
   time). `range` is re-iterable.
4. `take(n)` / `drop(n)` require a non-negative integer — negative, `NaN`, or
   non-integer `n` throws `RangeError` at call time, not at consumption.
5. `flatMap(fn)` flattens **exactly one level** of any iterable the callback returns
   — **except strings**, which pass through whole (never exploded into characters).
   Non-iterable results are yielded as-is.
6. **Re-iterability follows the source**: with an array source the chain can be
   consumed twice and yields the same elements both times; a generator source is
   single-pass — the second consumption is empty (documented, not "fixed").
7. **Early termination propagates `return()`** to the source: truncation by `take`
   and consumption by `first()` both run a source generator's `finally` block.
8. `reduce(fn, init?)`: with `init`, folds from it; without, the first element seeds
   the accumulator; reducing an empty sequence with no `init` throws `TypeError`.
   `first()` returns the first element or `undefined`, and closes the iterator.

## Edge cases you must handle

- Building a chain executes nothing — callbacks uncalled until consumption
- `take(3)` on an infinite chain: the mapper runs exactly 3 times, then terminates
- `take(0)` on an infinite source: yields `[]` without pulling a single element
- A filter matching nothing on a finite source → `[]`
- `flatMap` over mixed results: arrays and Sets flatten one level; strings, `null`, and other non-iterables pass through intact
- `take(-1)`, `take(NaN)`, `take(1.5)` (and same for `drop`) → `RangeError`
- Array source: the same chain `.toArray()`s twice with equal results; generator source: second pass is empty
- Truncation by `take` runs the source generator's `finally` (cleanup)
- `first()` runs the source generator's `finally`, and terminates on an infinite chain
- `reduce` on an empty sequence with no initial value → `TypeError`; **with** an
  initial value → that initial value (reducer never called); a single-element
  sequence with no initial value returns that element (reducer never called)
- `flatMap` over a `Map` flattens into its `[key, value]` entries (a Map is
  iterable and not a string); `seq('abc')` yields one character per element

## Constraints

- No external libraries; no `Iterator.prototype` helpers (`Iterator.from`, native
  `.take`…) — build the stages yourself with **generators**. Plain modern JS (ESM).
- O(1) memory per stage: no stage may buffer the source (no internal `[...iterable]`).
- Stage callbacks receive the element value only.

## Example

```js
const firstThreeOddSquares = seq(range(1))   // 1, 2, 3, 4, 5, ... (infinite)
  .map((n) => n * n)                         // 1, 4, 9, 16, 25, ...
  .filter((n) => n % 2 === 1)                // 1, 9, 25, ...
  .take(3)
  .toArray()                                 // [1, 9, 25] — squaring ran only while needed

seq(['ab', [1, 2]]).flatMap((x) => x).toArray()  // ['ab', 1, 2] — strings stay whole
seq(range(0, 100, 7)).drop(2).first()            // 14
```

## What a senior answer looks like

- Each stage wraps the previous one in an object whose `[Symbol.iterator]` is a fresh
  generator invocation — that one shape gives laziness, chainability, *and*
  re-iterability over re-iterable sources for free
- Uses `for...of` inside stage generators so `break`/`return` automatically closes the
  upstream iterator — cleanup propagation without hand-written `try/finally` plumbing
- Validates `take`/`drop`/`range` arguments **eagerly**, before any lazy body runs —
  errors surface where the mistake was made, not at some distant consumption site
- `first()` explicitly calls `iterator.return?.()` instead of abandoning the iterator
- Can articulate the one-pass vs re-iterable distinction and where `flatMap`'s
  "everything iterable except strings" line comes from (strings are the classic
  accidental-flatten footgun)

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/06-lazy-iterables` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/06-lazy-iterables` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
