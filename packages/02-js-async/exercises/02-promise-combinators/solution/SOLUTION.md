# Solution notes — Promise Combinators from Scratch

## Approach

All four share one skeleton inside a `new Promise` executor:

1. **Single pass, index captured at subscription time.** `for…of` works on any
   iterable (array, `Set`, single-shot generator). `const i = index++` freezes each
   entry's input position in the subscription closure, so an entry that settles
   third can still write into slot 0 — input order without sorting or a second pass.

2. **Count pending down to zero** instead of comparing against a precomputed length.
   There is no length for a generator, and counting down makes the "last one settles
   us" trigger identical for `all`, `allSettled`, and `any`. The empty case falls out
   of an `index === 0` check after the loop — safe because `.then` callbacks can
   never run during the synchronous loop (promise jobs are microtasks).

3. **`Promise.resolve(entry)` coerces everything** — promises pass through, thenables
   are adopted, plain values wrap — and guarantees asynchronous settlement even for
   all-sync inputs: subscription itself is what defers, so callers can never observe
   a synchronously-settled combinator.

The four then differ only in wiring:

- `all` — fulfillment fills a slot and decrements; rejection **is** the outer
  `reject` (fail-fast, no flag needed).
- `allSettled` — both paths funnel into one `record(i, outcome)`; the outer `reject`
  is never referenced, which is the code-level proof it can't reject.
- `any` — mirror image of `all`: fulfillment **is** the outer `resolve`; rejections
  fill `errors[i]` and only when the counter hits zero do we build
  `new AggregateError(errors, 'All promises were rejected')`.
- `race` — every entry gets `.then(resolve, reject)`; the first settlement wins and
  the rest hit no-ops. Zero entries → nobody ever calls them → forever pending.

## Key decisions & tradeoffs

- **No `settled` flags anywhere.** A promise's `resolve`/`reject` are already
  idempotent no-ops after first settlement — re-implementing that with booleans is
  the classic mid-level tell. The only state we keep is what the spec demands
  (slots, counters, errors).
- **Losing rejections are pre-handled.** Attaching `.then(…, reject)` (or the
  recording handler) to *every* entry marks each entry's rejection as handled, so a
  loser rejecting after the winner cannot fire `unhandledRejection`. This mirrors the
  native combinators, and it's why the naive `if (done) return` early-exit variants
  that *skip subscribing* are wrong twice over: they can't fail fast AND they leak
  unhandled rejections.
- **`errors[i] = reason` (sparse writes) over `errors.push(reason)`** in `any`: push
  would record settlement order; the spec (and any sane debugging session) wants
  input order.
- **Iteration errors reject naturally**: the `for…of` runs inside the executor, so a
  throwing iterable rejects the returned promise instead of throwing synchronously —
  same as native.

## Complexity

- Time: O(n) subscriptions + O(1) per settlement. Space: O(n) for slots/errors
  (`race`: O(1)).
- No polling, no timers — entirely settlement-driven.

## What interviewers probe next

- *"Why does `race([])` hang forever instead of resolving?"* — There is no neutral
  element for "first to settle": neither fulfilling nor rejecting would be honest.
  `all`/`any` have identity values (vacuous truth `[]`, vacuous falsity
  `AggregateError`) — `race` doesn't. Follow-up: that's why production code wraps
  race inputs with a timeout entry.
- *"How would you add an `AbortSignal` so `all` cancels the losers on failure?"* —
  Combinators can't cancel promises (promises aren't cancellable); you pass the
  signal to the *work producers* and have `all`'s rejection path call
  `controller.abort()`. Distinguishing settlement from cancellation is the senior
  point.
- *"What changes for `Promise.all`'s real spec compliance?"* — The native version
  also handles a throwing `Symbol.iterator`/`next` (works here via the executor),
  and reads `.then` once per entry via `Promise.resolve` internals; a from-scratch
  `resolve` would need the thenable-adoption guards from the previous exercise.
- *"`allSettled` never rejects — so how do you know it finished with failures?"* —
  Scan the outcomes (`outcomes.some(o => o.status === 'rejected')`); or discuss a
  variant returning `{ fulfilled, rejected }` partitions for ergonomics.
