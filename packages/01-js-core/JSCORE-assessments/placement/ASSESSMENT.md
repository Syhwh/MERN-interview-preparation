# Evaluator notes — js-core placement

Closed-book, 45 min, no `solution/` by design. Emit a **per-thread verdict** (four
verdicts), never a single pass/fail. Both suites use the same four `describe` names,
so a thread's verdict is simply the union of its visible + held-out results.

## What each thread probes, and what a failure means

### value-vs-reference (`withScore`, `addTag`)

Probes: objects/arrays are references; "update" means "new copy" unless the contract
says otherwise.

- *"returns a copy … other fields intact"* fails → doesn't know spread/`Object.assign`;
  likely mutating and returning the input.
- *frozen-input tests* fail with a TypeError from assignment → writes straight into
  the argument (`player.score = …`, `tags.push(…)`).
- Held-out *aliasing* test fails → returns a correct-looking value but mutated the
  shared object; the learner thinks copies happen automatically on assignment.
- Held-out *"fresh object even when score unchanged"* / *"result push leaks back"*
  fail → returns the input opportunistically or shallow-aliases the same backing array.

### array-methods (`inStockNames`, `sortedByPrice`, `totalStockValue`)

Probes: fluency with `filter`/`map`/`reduce`, and knowing `sort` mutates in place.

- *"leaves the input array in its original order"* fails while the sorted output is
  right → the classic `products.sort(...)` without copying first. This exact
  misconception is the reason the test exists; the message names it.
- Held-out *stability* test fails → hand-rolled comparator or sort-then-reverse
  tricks; also catches comparators returning booleans.
- Held-out *"already-sorted input still returns a new array"* fails → returns the
  input when no work seems needed (identity/copy confusion again, surfacing in the
  array thread).
- *order tests* fail → assumes iteration/result order is negotiable (e.g. sorted by
  stock, or built from an object intermediate).

### closures (`makeCounter`, `makeAccumulator`)

Probes: each factory call creates a fresh scope; returned functions close over their
own variables.

- *independence* tests fail → state hoisted to module level (one shared `count`), the
  defining pre-mid closure misconception.
- Held-out *loop* test fails → shares one variable across iterations or stores state
  on the factory itself.
- *"value() must not change the count"* fails → conflates read and write paths.

### this-in-callbacks (`bindAll`)

Probes: an extracted method loses its receiver; `Function.prototype.bind` fixes it
permanently.

- *extracted-method* tests fail → doesn't know `this` is call-site-determined; may
  have "bound" by wrapping incorrectly or not at all.
- *TypeError* test fails → no input validation, or throws the wrong error type.
- Held-out *foreign `this` via `call()`* fails → used a re-wrapping trick instead of a
  real bind (bind must win over later `call`).
- Held-out *forEach* test fails → binding works in isolation but not under real
  callback plumbing (extra args, no receiver).

## Per-thread verdict rubric → start point

| Thread result | Verdict | Start point |
| --- | --- | --- |
| All visible + held-out green, inside time box | **mid-ready** | Start that thread at js-core **mid/01** and skip nothing earlier is needed — begin the mid tier for that thread immediately. |
| Any red, or green only past the time box / after fumbling | **remediate** | Redo the pre-mid material for that thread, then re-place. Do NOT let them enter mid "and catch up" — begin js-core mid at 01 and skip nothing only once the thread re-places green. |

All four threads mid-ready → the learner starts the mid tier at 01 with no
remediation. One or two shaky threads → targeted remediation for those threads only;
the confident threads do not need re-testing until the retake sitting.

## Held-out rotation guidance

Rotate probes between sittings so a retake measures the concept, not recall. Keep the
category and describe-block name; swap the scenario. Equivalent variants:

- **Mutation under aliasing**: alias stored inside another structure
  (`team.captain === player`); `withScore` where the caller compares before/after
  snapshots; `addTag` where the input is later `JSON.stringify`d and compared.
- **Iteration-order assumptions**: equal-price run of 3+ items in a different
  position; a catalogue pre-sorted descending; `inStockNames` where stock counts are
  anti-correlated with input order.
- **Closure independence**: counters stored in a `Map` keyed by name; an accumulator
  created inside a `.map()` callback; a counter created, discarded, and recreated
  (stale-state check).
- **Extracted-method `this`**: method passed to `setTimeout`-shaped invoker
  (`const run = (cb) => cb()`); destructuring two methods at once; `bindAll` called
  twice (must stay correct, not double-wrap into breakage).

Keep rotated suites at 8–12 tests and keep the four describe names identical to
`test/visible.test.js` — the per-thread verdict mapping depends on them.
