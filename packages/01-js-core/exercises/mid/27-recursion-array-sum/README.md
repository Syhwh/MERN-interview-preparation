# 27 — Recursion: Array Sum, From Naive to Stack-Safe

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: recursion, tail recursion, tree recursion, trampoline, the call stack

## Statement

"Sum an array" sounds trivial — until the array is a hundred thousand elements deep,
or the numbers are buried inside nested arrays, or someone asks you to do it *without a
loop*. This exercise walks the same problem through four recursive shapes so you can
feel where naive recursion shines and where it falls off a cliff.

You will write four functions. Every one of them must be **recursive** — no
`Array.prototype.reduce`, no `flat()`, no single `for`/`while` loop that walks the whole
array. The point is to demonstrate recursion, including the technique that keeps
recursion alive on inputs large enough to blow the call stack.

## Requirements

1. `sum(arr)` — the sum of a flat array of numbers, computed as **head + sum(rest)**
   (linear, non-tail recursion). `sum([])` is `0`.
2. `sumTail(arr, acc = 0)` — the same sum, but **tail-recursive**: the recursive call is
   the last thing evaluated and carries a running `acc`umulator. `sumTail([])` is `0`.
3. `sumDeep(nested)` — the sum of **every number at any depth** of an arbitrarily nested
   array (**tree recursion**: recurse into each sub-array). Non-number leaves — strings
   (never coerced, so `'1'` contributes nothing), booleans, `null`, `undefined`, plain
   objects (not recursed into) — are skipped, as are array **holes**. `NaN` is skipped too
   (it would poison the total). `±Infinity`, by contrast, **is** summed — the only value
   filtered out here is `NaN`, so `sumDeep([Infinity, 1])` is `Infinity` (this is a
   deliberate contrast with sibling exercise 10's `deepSum`, which requires `isFinite`).
   `sumDeep([])` is `0`.
4. `sumSafe(arr)` — the sum of a flat array that must **not** throw
   `RangeError: Maximum call stack size exceeded`, even for 200 000 elements. Naive
   linear recursion overflows here; you must keep it recursive while staying stack-safe
   (a **trampoline** of thunks, or bounded **chunked recursion**). `sumSafe([])` is `0`.

## Edge cases you must handle

- Empty array → `0` for all four functions.
- Single element → that element.
- Negative numbers sum correctly.
- `sumDeep` over deeply nested arrays (e.g. `[1, [2, [3, [4]]]]`) and structures nested
  hundreds of levels deep — it must recurse past one level, not just the top.
- `sumDeep` ignores non-number leaves (strings, booleans, `null`, `undefined`, objects,
  holes) and skips `NaN`, but **sums `±Infinity`**.
- `sumSafe` sums a 200 000-element array without a stack overflow, while `sum` and
  `sumTail` stay correct on small inputs.

## Constraints

- No external libraries. Plain modern JS (ESM).
- **Solutions must be recursive.** No `reduce`, no `flat()`, no `for`/`while` loop that
  iterates the entire array in one frame. (A bounded loop over a *fixed-size chunk*
  inside a chunked-recursion strategy is fine — the recursion still drives the walk.)
- `sum` must be written in the `head + sum(rest)` shape; `sumTail` must be tail-shaped
  with an accumulator.

## Example

```js
sum([1, 2, 3, 4])              // 10
sumTail([1, 2, 3, 4])          // 10
sumDeep([1, [2, [3, 'x']], 4]) // 10  (the 'x' is skipped)
sumSafe(Array(200_000).fill(1)) // 200000  (no stack overflow)
```

## What a strong answer looks like

- Base case first: `arr.length === 0 → 0` (or `→ acc`) sits at the top, so the recursive
  body only handles the general case.
- Can articulate the difference between `sum` (each frame waits on `head + …`, so the
  stack grows to `arr.length`) and `sumTail` (nothing left to do after the call) — **and**
  knows that JS engines (V8) don't do tail-call optimization, so `sumTail` is *not*
  actually stack-safe. That gap is exactly what `sumSafe` exists to close.
- `sumDeep` recurses into arrays and treats `typeof x === 'number' && !Number.isNaN(x)`
  as the only additive case — genuine tree recursion, not a `flat()` shortcut.
- `sumSafe` uses a **trampoline** (recursion expressed as thunks, bounced by a driver
  loop so the stack never grows) or **chunked recursion** (recurse once per bounded
  chunk, so depth is `length / chunkSize`), and can explain *why* naive recursion
  overflows at ~10⁴–10⁵ frames.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/27-recursion-array-sum` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/27-recursion-array-sum` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
