# 25 — Recursion: Factorial, Three Ways

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: recursion, tail recursion, trampolines, BigInt, stack safety

## Statement

"Write factorial" is a warm-up. The *interesting* version is the one where the interviewer
keeps raising `n` until your code either overflows a number or overflows the call stack —
because that's where the real topics live: naive recursion, the accumulator pattern, the
fact that JavaScript engines don't do tail-call optimization, and how a **trampoline**
buys you unbounded recursion depth anyway.

Implement the same computation three ways, each returning a **`BigInt`** so results stay
exact well past `20!` (the largest factorial that fits in a JS `Number`).

Implement `factorial`, `factorialTail`, and `factorialTrampoline`.

## Requirements

1. `factorial(n)` — the **naive** recursive definition: `factorial(n) = n * factorial(n-1)`,
   with base case `factorial(0) === 1n`. Returns a `BigInt`. If `n` is not a non-negative
   integer, throw a `RangeError`.
2. `factorialTail(n, acc = 1n)` — **tail-recursive** with an accumulator: the recursive call
   is the last thing evaluated, and the running product is threaded through `acc`. Same
   validation and `BigInt` result. `factorialTail(0) === 1n`.
3. `factorialTrampoline(n)` — **stack-safe** for very large `n`. `factorialTrampoline(100000)`
   must **not** throw `RangeError: Maximum call stack size exceeded`. Implement it as
   recursion driven by a **trampoline**: the recursive step returns a *thunk* (a zero-arg
   function) instead of calling itself, and a small driver loop keeps invoking thunks until
   a real value comes back. Same validation and `BigInt` result.

## Edge cases you must handle

- `factorial(0)`, `factorialTail(0)`, `factorialTrampoline(0)` all return `1n`.
- `factorial(1)` and `factorialTail(1)` return `1n`.
- Negative `n`, non-integers (`2.5`), and non-numbers throw `RangeError` — for all three.
- Large `n`: `factorialTrampoline(50000)` completes and returns the mathematically correct
  value (the naive version would overflow the call stack long before this).
- Results past `20!` stay exact because they're `BigInt`, not `Number`.

## Constraints

- No external libraries. Plain modern JS (ESM).
- **Solutions must be recursive.** `factorial` and `factorialTail` are ordinary recursion;
  `factorialTrampoline` must be structured as **recursion-with-a-trampoline** (thunks driven
  by a loop) — not a plain `for`/`while` accumulation dressed up as factorial.
- All three return `BigInt`. Multiply with `BigInt(n)`, and use `1n` for the base case.
- Validate at the boundary: reject bad `n` with `RangeError` before recursing.

## Example

```js
factorial(5)                       // 120n
factorialTail(5)                   // 120n
factorialTrampoline(5)             // 120n

factorial(21)                      // 51090942171709440000n  (exact — a Number would round)

factorialTrampoline(50000)         // a 213236-digit BigInt, computed without a stack overflow

factorial(-1)                      // throws RangeError
factorial(2.5)                     // throws RangeError
```

## What a strong answer looks like

- The candidate can state the base case (`0! === 1`) up front and explain why it makes the
  recursion terminate — and that `1!` falls out of it for free.
- **Naive vs tail-recursive**: they know that `n * factorial(n-1)` has "work left to do
  after the call" (the multiply), so each frame must stay on the stack, whereas the
  accumulator version does its multiply *before* recursing — a genuine tail call.
- They know the punchline: **V8 does not implement tail-call optimization**, so
  `factorialTail` still grows the stack in practice — which is exactly *why* the trampoline
  exists. The trampoline returns thunks and drives them from a loop, so recursion depth is
  bounded by one stack frame regardless of `n`.
- **`BigInt`, not `Number`**: they reach for `BigInt` because `21!` already exceeds
  `Number.MAX_SAFE_INTEGER`, and they use `1n`/`BigInt(n)` consistently rather than mixing
  number and bigint (which throws).

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/25-recursion-factorial` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/25-recursion-factorial` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
