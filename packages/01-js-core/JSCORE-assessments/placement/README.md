# Placement — js-core

**Difficulty**: Placement · **Time box**: 45 min · **Topics**: value vs reference, immutability, array methods, closures, `this` in callbacks

## Statement

Before starting the js-core **mid** tier, place yourself. This checks the four capability
threads that separate pre-mid from mid — and what separates them is *semantics*, not clever
abstractions. Implement all eight functions in `src/index.js`. Each thread is graded
**independently**: a shaky thread never drags down a confident one, and there is no single
pass/fail. Every function's exact signature, an example, and its restriction are spelled
out below — you should never have to guess what is asked.

## The four threads

### Thread 1 — value-vs-reference

**`withScore(player, score)`** → a NEW player object with `score` replaced, every other
field kept. **Must not modify the input.**
```js
const p = { name: 'Ana', score: 3, team: 'red' }
withScore(p, 9)   // → { name: 'Ana', score: 9, team: 'red' }
p.score           // → 3   (unchanged — you returned a copy)
```

**`addTag(tags, tag)`** → a NEW array with `tag` appended. **No `push`/`splice`/length
tricks — the input array must be untouched.**
```js
const t = ['a', 'b']
addTag(t, 'c')    // → ['a', 'b', 'c']
t                 // → ['a', 'b']   (unchanged)
```

### Thread 2 — array-methods

**`inStockNames(products)`** → the `name` of every product with `stock > 0`, in input
order. **`sortedByPrice(products)`** → a NEW array ordered by ascending `price`, ties keep
their original order (stable); **the input array's order is unchanged after the call.**
**`totalStockValue(products)`** → the sum of `price * stock` over all products (empty → 0).
```js
const catalogue = [
  { name: 'pen',  price: 2, stock: 0 },
  { name: 'book', price: 5, stock: 3 },
  { name: 'ink',  price: 5, stock: 1 },
]
inStockNames(catalogue)    // → ['book', 'ink']
sortedByPrice(catalogue)   // → [pen, book, ink]  (book before ink — stable tie)
totalStockValue(catalogue) // → 0 + 15 + 5 = 20
```

### Thread 3 — closures

**`makeCounter(start = 0)`** → `{ increment(): number, value(): number }` with its OWN
private count. **`makeAccumulator(initial = 0)`** → `(n) => runningTotal`, independent per
call. **Two counters must never share state.**
```js
const a = makeCounter(); const b = makeCounter(10)
a.increment()  // → 1
a.increment()  // → 2
b.value()      // → 10   (b is untouched by a)
```

### Thread 4 — this-in-callbacks

**`bindAll(obj, methodNames)`** → binds each listed method to `obj` IN PLACE and returns
the same `obj`, so a method still works when extracted and called as a plain callback.
**Throws `TypeError` if a listed name is not a function on `obj`.**
```js
const timer = { n: 0, tick() { this.n++ } }
bindAll(timer, ['tick'])
const t = timer.tick
t(); t()
timer.n        // → 2   (this still points at timer)
```

## Rules

- **Closed-book**: no docs, no MDN, no search, no AI, no peeking at exercises or solutions.
- 45 minutes on a timer. Run the visible tests as often as you like.
- **Do not modify the tests.** Plain modern JS, no external libraries.
- Restrictions above are enforced by tests — a solution that mutates an input, or that
  reorders the caller's array, fails the specific test that checks it.

## Your result — a verdict per thread (never one pass/fail)

For each thread, on its own:

- **Confident** — all visible **and** held-out tests for that thread green → start that
  thread at **`exercises/mid/01`** and skip nothing.
- **Shaky** — any test in that thread red, or green only after fumbling past the time box →
  do the **junior** exercises for that thread first, then **re-take this placement**:

  | Shaky thread | Do these first |
  |---|---|
  | value-vs-reference | `exercises/junior/01-value-vs-reference`, then `04-destructuring-and-spread` |
  | array-methods | `exercises/junior/03-array-methods` |
  | closures | `exercises/junior/02-scope-and-closures` |
  | this-in-callbacks | `exercises/junior/07-this-in-callbacks` |

  (A junior thread names its own mid successor, so once it's green you know where to rejoin.)

A **held-out suite exists** — evaluator-owned, probing the same four threads with harder
variants in these categories: mutation under aliasing, iteration-order assumptions, closure
independence, extracted-method `this`. The specifics are intentionally not documented.

## Run

- `pnpm vitest run packages/01-js-core/JSCORE-assessments/placement` — visible suite.
- `pnpm test:held-out` — the evaluator runs the held-out suite after your time box ends.

## Re-placement

If a thread came out shaky: do its junior exercises, then retake. The evaluator rotates the
held-out probes between sittings (equivalent variants of the same categories), so a retake
measures the concept, not your memory of the last probe.
