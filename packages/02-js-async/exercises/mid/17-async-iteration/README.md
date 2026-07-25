# 17 — Async iteration

**Difficulty**: Mid · **Time box**: 35 min · **Topics**: sync & async generators, `async function*`, `for await...of`, lazy pull, iterator cleanup (`return()`)

**Feeds**: `02-js-async/senior/08-async-generators` (backpressure-aware pagination, `return()`-propagation cleanup, concurrent `merge`). This exercise is the usage-level rung that first makes async generators, lazy pull, and single-source cleanup observable — senior/08 then builds the full streaming toolkit on top.

## Statement

Streaming data — paginated APIs, event feeds, log tails — is consumed with `for await...of` over an **async iterable**, one value at a time, as it arrives. Before building streaming combinators you need a working feel for the primitives underneath: a plain `function*` generator, its `async function*` cousin that awaits between yields, and the two habits that make async iteration safe — pulling **lazily** (do no work until a value is asked for) and **closing** a source you stop reading early.

You implement five usage-level helpers. You do **not** build a promise or a scheduler — you use `function*` / `async function*` and the async-iterator protocol directly, and pin down their pull and cleanup semantics.

## Requirements

1. `range(start, end)` — a **sync** generator (`function*`) over the half-open integer range `[start, end)`: yields `start, start+1, …, end-1`, and nothing when `end <= start`. Each call returns a fresh, independent iterator.
2. `asyncFrom(values, delayMs = 0)` — an **async** generator (`async function*`) over a sync iterable `values`, awaiting `delayMs` **before each yield**, so a consumer observes one value per `delayMs` tick.
3. `collect(asyncIterable)` — drain an async iterable into an array by consuming it with `for await...of`; resolve with the values in order.
4. `mapAsync(asyncIterable, fn)` — an async generator yielding `fn(value)` for each value. It must stay **lazy**: pulling one value from `mapAsync` pulls **exactly one** value from the source (no read-ahead, no buffering).
5. `take(asyncIterable, n)` — an async generator yielding the first `n` values, then stopping — and **closing** the source by calling its iterator's `return()` (if present) so the source can run its cleanup. `n === 0` yields nothing and leaves the source untouched.

## Edge cases you must handle

- `range` with `end <= start` (including `start === end`) yields nothing; negative and zero-crossing bounds work.
- `range` returns a fresh iterator per call — draining one does not exhaust another.
- `asyncFrom` over an empty iterable yields nothing and leaves no timer pending; any sync iterable (e.g. a `Set`) is accepted, not just arrays.
- `collect` on a **plain array** rejects — an array is a *sync* iterable, not an async one.
- `mapAsync` laziness is observable: consuming `k` mapped values pulls exactly `k` upstream values, never more.
- `take(source, n)` with `n` greater than the source length yields all values, no error.
- `take(source, 0)` yields nothing and never opens the source (nothing to close).
- `take` closes the source it opened: after it stops it calls the source iterator's `return()` once.
- Invalid input is a programmer error surfaced as a `TypeError`: non-integer `range` bounds; a non-iterable `values` or negative/non-integer `delayMs` for `asyncFrom`; a non-async-iterable source for `collect`/`mapAsync`/`take`; a non-function `fn`; a negative or non-integer `n`. (Generators validate when iteration begins; `collect`, being a regular async function, rejects.)

## Constraints

- Plain modern JS (ESM). No external libraries. Use `function*`, `async function*`, `for await...of`, and the async-iterator protocol directly — do not hand-roll iterator objects where a generator will do.
- **Lazy throughout**: constructing `mapAsync`/`take` must consume nothing; work happens only as the consumer pulls.
- No busy-waiting and no real sleeps for timing — `asyncFrom`'s delay is a single `setTimeout` per value.

## Example

```js
;[...range(1, 5)] // [1, 2, 3, 4]

const out = await collect(asyncFrom(['a', 'b', 'c'], 100)) // ['a','b','c'], one per 100ms
const tens = await collect(mapAsync(asyncFrom([1, 2, 3], 10), (n) => n * 10)) // [10, 20, 30]
const first2 = await collect(take(asyncFrom([1, 2, 3, 4, 5], 10), 2)) // [1, 2] — source closed, 3..5 never pulled
```

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/17-async-iteration` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/17-async-iteration` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
