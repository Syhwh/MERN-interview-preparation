# 08 — Async Generators & Streaming Combinators

**Difficulty**: Senior · **Time box**: 90 min · **Topics**: async iterators, lazy evaluation, backpressure, cancellation & cleanup, `for await...of`

## Statement

Streaming data — paginated APIs, event feeds, log tails — is where `for await...of` and
async generators earn their keep: you process items as they arrive without buffering the
whole dataset, and a `break` should stop upstream work immediately. Getting that right
means understanding **lazy pull** (nothing is fetched until consumed) and **cleanup**
(when the consumer stops early, sources must be told). You are building the streaming
toolkit.

Implement five async-iteration primitives:

```js
paginate(fetchPage)              // async generator over a cursor-paged API
mapAsync(source, fn)             // transform each value (fn may be async)
filterAsync(source, predicate)   // keep values where predicate holds (may be async)
takeAsync(source, n)             // first n values, then stop and clean up the source
merge(...sources)                // interleave many sources in settlement order
```

All of them accept **any async or sync iterable** as `source` where a source is taken,
propagate early termination (a `break` in the consumer) to the source(s), and are
themselves lazy — they do no work until iterated.

## Requirements

1. **`paginate(fetchPage)`** — async generator. `fetchPage(cursor)` resolves
   `{ items, nextCursor }`; the first call gets `undefined`, and `nextCursor === null`
   means "no more pages". Yields items **one at a time, across pages**. Pages are fetched
   **lazily**: page N+1 is not requested until page N's items have been fully consumed.
2. **`mapAsync(source, fn)`** — async generator yielding `await fn(value)` for each value.
   `fn` may be sync or async. Accepts sync or async iterables.
3. **`filterAsync(source, predicate)`** — async generator yielding each `value` for which
   `await predicate(value)` is truthy. `predicate` may be sync or async.
4. **`takeAsync(source, n)`** — async generator yielding at most the first `n` values,
   then stopping. When it stops early (reached `n` before the source is exhausted) it
   must call the source iterator's `return()` so the source can run its cleanup
   (`try/finally`). `n <= 0` yields nothing and still cleans up.
5. **`merge(...sources)`** — async generator that races all sources and yields values in
   **settlement order** (whichever source produces its next value first wins), continuing
   until every source is exhausted. If any source **throws**, `merge` propagates the
   error **after** calling `return()` on all still-active sources (cleanup, then reject).
6. **Early-termination propagation**: for every combinator, if the consumer breaks out of
   the `for await`, the combinator's own `return()` runs and it calls `return()` on its
   underlying source(s). (A `for await...of` calls the iterator's `return()` on `break` —
   your generators inherit this, but `merge` must forward it manually to its children.)

## Edge cases you must handle

- `paginate`: an **empty page** (`items: []`) with a non-null cursor → continue to the
  next page, don't stop
- `paginate`: a single-page result (`nextCursor: null` on the first page)
- `paginate`: laziness is observable — a `break` after the first page's items must mean
  page 2 was never fetched (assert via a fetch-call log)
- `mapAsync`/`filterAsync` fed a **sync iterable** (e.g. an array) work correctly
- `filterAsync` with an async predicate
- `takeAsync`: breaking mid-page / mid-source triggers the source's `finally` cleanup
- `takeAsync(source, 0)` → yields nothing, still calls `return()`
- `takeAsync(source, n)` with `n` greater than the source length → yields all, no error
- `merge`: interleaves by settlement order (deferred-controlled sources prove it)
- `merge` with one **empty** source among non-empty ones
- `merge` error path: a throwing source causes `return()` on the siblings before the
  rejection surfaces (assert cleanup ran)
- Breaking out of any combinator propagates `return()` to the source(s)
- `merge()` with no sources (and `merge` of all-empty sources) completes immediately,
  yielding nothing
- `takeAsync(source, n)` with `n <= 0` — including negative `n` — yields nothing and still
  calls the source's `return()`

## Constraints

- No external libraries. Plain modern JS (ESM), using `async function*` and
  `for await...of` / the async-iterator protocol directly.
- **Lazy throughout**: constructing a combinator must not consume its source; work
  happens only as the consumer pulls.
- `merge` must be **concurrent**, not sequential — it advances all sources at once and
  yields whoever settles first. No `await source[i]` in a blocking loop.
- Always release resources: every early exit calls `return()` on the sources it owns.
  No leaked pending reads that outlive the consumer where avoidable.

## Example

```js
const fetchPage = async (cursor) => {
  const pages = {
    undefined: { items: [1, 2], nextCursor: 'p2' },
    p2: { items: [3], nextCursor: null },
  }
  return pages[cursor]
}

const out = []
for await (const n of paginate(fetchPage)) out.push(n)
// out: [1, 2, 3]

const evensX10 = mapAsync(filterAsync([1, 2, 3, 4], (n) => n % 2 === 0), async (n) => n * 10)
for await (const v of evensX10) console.log(v) // 20, then 40

for await (const v of takeAsync(paginate(fetchPage), 2)) console.log(v) // 1, 2 — page 2 never fetched
```

## What a senior answer looks like

- `paginate` loops pages, `yield*`s (or iterates) each page's items, and stops on
  `nextCursor === null` — with `while (true)` + a `break`, not a recursive fetch that
  buffers
- The map/filter combinators use `for await...of` over the source, which gives them
  correct `return()` forwarding **for free** (the language runs the source's `finally`
  when the generator is torn down)
- `takeAsync` grabs the iterator explicitly and calls `iterator.return?.()` in a
  `finally`, understanding that `for await` already does this — but that reaching `n`
  is *its own* early stop it must handle
- `merge` keeps a `Map` of `iterator → in-flight next() promise`, `Promise.race`s the
  in-flight set, replaces only the settled one, and on error/early-return calls
  `return()` on every remaining iterator — the classic "race a set of promises, tagged
  by owner" pattern
- Normalizes sync and async iterables via `Symbol.asyncIterator ?? Symbol.iterator`
- Can explain backpressure: because consumers *pull*, a slow consumer naturally throttles
  fetching — no unbounded buffer

## Run

- `pnpm vitest run packages/02-js-async/exercises/senior/08-async-generators` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/senior/08-async-generators` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
