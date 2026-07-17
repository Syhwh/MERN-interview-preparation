# Solution notes — Lazy Iterables

## Approach

One class, one shape. `Seq` holds an **iterable** (not an iterator), and its
`[Symbol.iterator]()` simply delegates to that source. Every stage — `map`,
`filter`, `take`, `drop`, `flatMap` — returns a *new* `Seq` wrapping an object
literal whose `*[Symbol.iterator]()` is a generator that pulls from the upstream
`Seq` via `for...of`. That single shape buys the three hard properties at once:

- **Laziness** — a generator body doesn't run until something calls `next()`, so
  building a chain executes zero user callbacks; consumption pulls elements one at a
  time through every stage (`take(3)` over an infinite `range` runs the mapper
  exactly 3 times).
- **Re-iterability follows the source** — each `[Symbol.iterator]()` call invokes the
  stage generator *fresh*, which re-opens the upstream, which re-opens *its*
  upstream… all the way to the source. An array source restarts; a generator object's
  `[Symbol.iterator]` returns itself, so it's naturally single-pass (second
  consumption is empty — surfaced honestly, not patched over).
- **Cleanup propagation** — `for...of` closes its iterator (calls `return()`) on
  `break`, `return`, or `throw`. `take` stops with a `return` statement *inside* its
  loop rather than testing before the next pull, so truncation walks `return()` down
  the entire chain and the source generator's `finally` runs. `first()` does the same
  explicitly: `iterator.return?.()` in a `finally`.

`range` validates `step` eagerly, then returns a **re-iterable object literal** (not
a generator object) whose bound defaults to `±Infinity` in the direction of travel
when `end` is omitted.

## Key decisions & tradeoffs

- **Wrap iterables, not iterators.** Wrapping an iterator would force single-pass
  semantics on every chain and make re-iteration a caller-side surprise. Wrapping the
  iterable lets the source decide — the honest semantics of the protocol.
- **Eager argument validation** (`take`/`drop`/`range`): a `RangeError` inside a lazy
  body would surface at consumption time, far from the buggy call site. Validating at
  call time costs nothing and preserves the stack trace you actually want.
- **`take(0)` returns before opening the upstream iterator** — pulling even once from
  a paginated cursor or socket-backed source is an observable side effect.
- **`flatMap` flattens iterables except strings.** Strings are iterable, and
  exploding `'ab'` into `'a', 'b'` is the classic footgun; drawing the line at
  "one level of any iterable, strings pass through whole" matches what callers mean
  and is stated in the contract rather than left to surprise.
- **`reduce` seeds from the first element when `init` is omitted** and throws
  `TypeError` on an empty, seedless sequence — mirroring `Array.prototype.reduce` so
  there's no second set of fold semantics to learn.

## Complexity

- Time: O(1) work per element per stage; consuming n elements through k stages is
  O(n·k). Nothing is ever revisited.
- Space: O(k) generator frames for a k-stage chain — **no stage buffers the
  source**, which is the entire point: memory is independent of sequence length,
  including infinite ones.

## What interviewers probe next

- *"Why does `break` in a `for...of` clean up your source generator?"* — The
  iteration protocol: abrupt loop exit calls `iterator.return()`; a generator's
  `return()` resumes it as if `return` executed at the paused `yield`, running
  enclosing `finally` blocks. Each stage's `for...of` relays this upstream — chained
  cleanup with zero hand-written plumbing.
- *"How would you make a generator source re-iterable?"* — Accept a *factory*
  (`seq(() => gen())`) or cache elements as they're pulled (a replay buffer à la RxJS
  `shareReplay`) — the latter trades the O(1)-memory guarantee for re-iterability, so
  it should be opt-in.
- *"How do the new native `Iterator` helpers change this?"* — `Iterator.prototype.map/
  take/…` operate on **iterators**, so they're single-pass by construction and don't
  compose re-iterability; this design wraps iterables instead. Knowing the difference
  is the senior signal.
- *"Add `zip(other)` or an async variant?"* — `zip` needs manual `next()` on two
  iterators plus closing both on early exit (easy to leak one); async is the same
  architecture with `Symbol.asyncIterator` and `for await...of`.
