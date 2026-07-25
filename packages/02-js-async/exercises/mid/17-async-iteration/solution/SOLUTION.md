# Solution — Async iteration

## Approach

Each helper is written with the smallest generator construct that expresses it, so
the pull and cleanup semantics fall out of the language rather than bookkeeping.

- **`range`** is a bare `function*` counting `start` up to `end` with `i < end`
  (half-open). A generator function returns a fresh, independent iterator on every
  call, so two `range(0, 3)` iterators never share state — no extra work needed.
- **`asyncFrom`** is an `async function*` that `await`s a single `setTimeout`-backed
  `sleep(delayMs)` **before** each `yield`. Because the loop parks on `await`, the
  consumer only ever sees one value per delay — the timing is a property of the pull,
  not of a queue built up front.
- **`collect`** is a regular `async function` running `for await...of` into an array.
  Being a normal function (not a generator), its input validation throws — and thus
  rejects — immediately, before any pulling.
- **`mapAsync`** is an `async function*` whose whole body is
  `for await (const v of source) yield fn(v)`. `for await` pulls the source exactly
  once per iteration and suspends at the `yield`, so consuming one mapped value pulls
  exactly one upstream value — laziness for free, no buffer.
- **`take`** drives the source iterator by hand (`const it = source[Symbol.asyncIterator]()`)
  so it can stop after `n` and then, in a `finally`, call `it.return()` if present.
  The `finally` runs on both paths that end the generator — reaching `n`, or the
  consumer `break`ing — so the source is always told to clean up.

## Key decisions & tradeoffs

- **Async-iterable-only contract**: `collect`/`mapAsync`/`take` require
  `Symbol.asyncIterator` and reject a plain array. `for await` would silently accept
  a sync iterable, but demanding an async source keeps the teaching sharp and is the
  clean line below senior/08, which deliberately accepts *both* sync and async sources.
- **Validation is lazy for the generators, eager for `collect`**: a `function*` /
  `async function*` body does not run until the first `.next()`, so `range`/`asyncFrom`/
  `mapAsync`/`take` surface their `TypeError` when iteration begins, not at the call.
  `collect` is a plain async function, so it rejects up front. Naming *why* the two
  differ (generator bodies are lazy) is the point, not a wart to paper over.
- **`take(source, 0)` never opens the source**: with nothing pulled there is nothing
  to close, so it returns immediately without calling `Symbol.asyncIterator`. Senior/08
  takes the stricter "always `return()`, even for `n <= 0`" line; keeping the simpler
  rule here is the deliberate one-rung-below scoping.
- **`mapAsync` maps with a synchronous `fn`** (`yield fn(value)`, no `await`): the
  async surface here is the *source*, not the mapper. Awaiting `fn` — and racing
  concurrent maps — is senior/08's job.

## Complexity

O(1) additional space per helper (nothing is buffered) and O(k) time in the number of
values actually consumed — `k`, not the source length, because `mapAsync` and `take`
pull lazily. `asyncFrom` schedules exactly one timer per value, so under fake timers the
suite advances deterministically with no real waiting.

## What interviewers probe next

- **"Why does `take` call `return()` at all?"** An async source often holds a resource
  (an open cursor, a socket) released in a `try/finally`. If a consumer stops early
  without signalling the iterator, that `finally` never runs and the resource leaks —
  `return()` is how `for await`'s own `break` tells the source to clean up, and `take`
  must relay it.
- **"How is `mapAsync` staying lazy — what would break laziness?"** Any read-ahead:
  buffering the source, or mapping under `Promise.all`, would pull values the consumer
  never asked for. The `for await ... yield` shape guarantees one-in-one-out.
- **"What does senior/08 add on top of this?"** Sources that are sync *or* async,
  cursor-paged `paginate` that fetches page N+1 only after page N drains, concurrent
  `merge` in settlement order, and `return()` propagation through a whole combinator
  chain on early exit — the backpressure and cleanup depth this exercise only introduces.
