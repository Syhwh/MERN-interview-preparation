# Placement — js-core

**Difficulty**: Placement · **Time box**: 45 min · **Topics**: value vs reference, immutability, array methods, closures, `this` in callbacks

## Statement

Before starting the js-core **mid** tier, place yourself. This assessment checks the
four capability threads that separate pre-mid from mid — and what separates them is
*semantics*, not clever abstractions. The tasks are deliberately unglamorous: an
updated copy of an object, a filtered list, a counter, a method that survives being
passed as a callback. If these are automatic, mid-tier exercises will teach you new
things instead of re-teaching these.

Implement every function in `src/index.js` (signatures and contracts are in the JSDoc).
Each thread is graded **independently** — a shaky thread never drags down a confident
one, and there is no single pass/fail.

## The four threads

1. **value-vs-reference** — `withScore`, `addTag`. Can you return an updated copy
   without touching the original, when two variables may point at the same object?
   Verdict meaning: whether you can be trusted with shared data.
2. **array-methods** — `inStockNames`, `sortedByPrice`, `totalStockValue`. Transform,
   sort, and aggregate a small catalogue. One test fails *specifically* when the
   answers are right but the input array got reordered in place. Verdict meaning:
   whether you know which array methods mutate and which don't.
3. **closures** — `makeCounter`, `makeAccumulator`. Factories whose products own
   private, independent state. Verdict meaning: whether you understand that each call
   creates a fresh scope.
4. **this-in-callbacks** — `bindAll`. An object method handed around as a plain
   callback must keep reading its own object. Verdict meaning: whether you know when
   `this` is lost and how to fix it.

## Rules

- **Closed-book**: no docs, no MDN, no search, no AI assistance, no peeking at
  exercises or solutions in this repo.
- 45 minutes on a timer. Run the visible tests as often as you like.
- Do not modify the tests. Plain modern JS, no external libraries.

## Your result

Score each thread **on its own** — there is deliberately no overall pass/fail:

- **Confident** (all visible **and** held-out tests for that thread green) → start
  that thread's material at **mid/01**.
- **Shaky** (any test in that thread red, or green only after fumbling past the time
  box) → redo the **pre-mid material for that thread** before entering mid. A shaky
  thread caught now costs a day; caught inside mid exercises it costs a week.

A **held-out suite exists** for this assessment. It is evaluator-owned and probes the
same four threads with harder variants in these categories: mutation under aliasing,
iteration-order assumptions, closure independence, and extracted-method `this`. The
specifics are intentionally not documented here.

## Run

- `pnpm vitest run packages/01-js-core/JSCORE-assessments/placement` — visible suite
  (held-out is excluded from this run by design).
- `pnpm test:held-out` — evaluator runs the held-out suite after your time box ends.

## Re-placement

If any thread came out shaky: remediate, then retake. The evaluator rotates the
held-out probes between sittings (equivalent variants of the same categories), so a
retake measures the concept — not your memory of the previous probe.
