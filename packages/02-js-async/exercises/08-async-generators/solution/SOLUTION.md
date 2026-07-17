# Solution notes — Async Generators & Streaming Combinators

## Approach

Five primitives, one governing idea: **consumers pull, and pulling is where all work
happens**. Async generators give lazy evaluation and cleanup almost for free; the job is
to not accidentally break either.

- **`paginate`** — a `while (true)` loop: fetch the page for the current cursor,
  `yield*` its items, stop when `nextCursor === null`, otherwise advance the cursor. An
  empty page contributes nothing to `yield*` and falls through to the next fetch, so
  empty-but-not-final pages "just work". Laziness is structural: the next `fetchPage`
  sits after a `yield*`, so it can't run until the consumer has pulled every item of the
  current page. Break early and page N+1 is never requested.

- **`mapAsync` / `filterAsync`** — `for await...of` over the source. This is the key
  move: the language guarantees that when *this* generator is torn down (consumer
  `break`, `.return()`, or an error), the `for await` runs the source's `return()`. So
  cleanup forwarding needs zero explicit code. `fn`/`predicate` are `await`ed
  unconditionally, which transparently handles both sync and async callbacks.

- **`takeAsync`** — this one can't lean entirely on `for await`, because reaching `n` is
  *its own* stop condition, and it holds the source iterator by hand. It grabs the
  iterator via a sync/async normalizer, counts, and puts `iterator.return?.()` in a
  `finally`. The `finally` covers both exits: hitting `n`, and the consumer breaking out
  of `takeAsync` itself. `n <= 0` skips the loop but the `finally` still cleans up.

- **`merge`** — the interesting one. It races all sources concurrently and yields in
  settlement order:
  1. Keep a `Map<iterator, Promise<{iterator, result}>>` — each iterator's *in-flight*
     `next()`, tagged with its owner.
  2. `Promise.race(pending.values())` → the first source to settle.
  3. If it's `done`, drop it; otherwise **re-arm that iterator before yielding** (so
     every source keeps advancing while the consumer works) and yield the value.
  4. A `finally` calls `return()` on every still-pending iterator — covering consumer
     `break`, a source throwing (its rejection surfaces out of the race), and normal
     completion. Cleanup uses `Promise.allSettled` so one source's cleanup error can't
     mask the original outcome.

  Tagging the promise with its owner is what makes "replace only the settled one"
  possible — a bare `Promise.race` loses track of *which* source won.

## Key decisions & tradeoffs

- **Re-arm before yield in `merge`**: yielding first would serialize the sources (only
  one `next()` outstanding at a time) — that's a `concat`, not a `merge`. Re-arming first
  keeps all sources in flight, which is the whole point, at the cost of buffering at most
  one value per source.
- **Sync/async normalization** via `Symbol.asyncIterator ?? Symbol.iterator`: lets every
  combinator accept plain arrays. `mapAsync`/`filterAsync` get it implicitly from
  `for await` (which already accepts sync iterables); `takeAsync`/`merge` need it
  explicitly because they drive the iterator manually.
- **`for await` vs manual iteration**: used `for await` wherever the *only* stop is
  source exhaustion or teardown (map/filter), and manual iteration only where there's an
  independent stop condition (`takeAsync`'s `n`, `merge`'s race). Manual iteration means
  owning cleanup — hence the `finally` blocks.
- **`Promise.allSettled` in cleanup**: a source whose `return()` rejects shouldn't
  prevent the others from being cleaned up, nor replace the error the consumer actually
  cares about.
- **Backpressure is automatic**: because everything is pull-based, a slow consumer
  throttles the whole pipeline — no queue can grow without bound. Worth stating; it's the
  reason to prefer generators over push-based streams for many jobs.

## Complexity

- `paginate`/`map`/`filter`/`take`: O(1) extra state, O(items consumed) time.
- `merge`: O(k) live promises for k sources; each yielded value costs one `race` over
  the pending set (V8 races are O(k)). Total O(total items · k) in the naive race — fine
  for modest fan-in; a settled-queue design would drop the per-yield factor.

## What interviewers probe next

- *"Why does breaking a `for await` clean up the source?"* — The async-iteration
  protocol calls `iterator.return()` when the loop exits abnormally; an async generator's
  `return()` resumes it at the suspended `yield` as if a `return` ran there, so `finally`
  blocks execute. Our combinators inherit this; `merge` is the one place we forward it by
  hand because it owns multiple children.
- *"What if two `merge` sources settle in the same tick?"* — `Promise.race` resolves with
  the first to settle in queue order; ties break by insertion order into the race. Both
  values are delivered on successive iterations — none is lost.
- *"How would you add concurrency limits to `paginate` (prefetch next page)?"* — Kick off
  `fetchPage(nextCursor)` while yielding the current page's items, then await it when the
  page empties. That trades strict laziness for latency hiding — and you must cancel the
  prefetch on early `break`, which is exactly the cleanup discipline `merge` already
  demonstrates.
- *"`mapAsync` with a concurrency of N?"* — Maintain a window of N in-flight `fn(value)`
  promises and yield as they settle (like `merge` internally). Ordering vs throughput is
  the tradeoff: preserve input order (buffer) or yield in completion order.
