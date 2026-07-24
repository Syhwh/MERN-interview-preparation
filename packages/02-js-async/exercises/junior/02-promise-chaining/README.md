# 02 — Promise Chaining

**Difficulty**: junior · **Time box**: 25 min · **Topics**: promises, `.then`, `.catch`, chaining, error propagation

## Statement

A chain of async steps is written with `.then`: each `.then` receives the previous
result and **returns** the next promise. Return it — do not nest a new `.then` inside the
callback — and the chain stays flat and readable, with one `.catch` at the end catching a
rejection from *anywhere* in the chain.

You are given three provided pipeline steps (already written in your file, do not change
them): `validate`, `applyDiscount`, and `toReceipt`. Each returns a promise. `validate`
**rejects** on a negative number.

Implement two functions:

- `chain(value)` — thread `value` through `validate → applyDiscount → toReceipt` using
  `.then`, and resolve with the final receipt string.
- `firstOrDefault(promise, fallback)` — resolve with the promise's value, or with
  `fallback` if the promise rejects, using `.catch`.

## Signatures

```js
chain(value: number): Promise<string>
firstOrDefault(promise: Promise<T>, fallback: T): Promise<T>
```

## Requirements

1. `chain(value)` returns a `Promise` that resolves to `toReceipt(applyDiscount(validate(value)))`,
   i.e. `"total:" + (value - 1)` for a valid input.
2. Every step runs in order; the value threads through — each `.then` **returns** the
   next step's promise.
3. If `validate` rejects (negative input), `chain` rejects with that same error — the
   later steps never run.
4. `firstOrDefault(promise, fallback)` resolves with the promise's value when it fulfills.
5. `firstOrDefault` resolves with `fallback` (does **not** reject) when the promise
   rejects. Use a single `.catch`.

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use `.then` / `.catch` here — not `async`/`await` (that is exercise 03). The point is
  to see how promises chain.
- Do not change the provided `validate` / `applyDiscount` / `toReceipt` steps.

## Example

```js
await chain(10) // "total:9"   (validate 10 -> discount 9 -> receipt)
await chain(1) // "total:0"
await chain(-1) // rejects with Error('negative not allowed')

await firstOrDefault(Promise.resolve('ok'), 'fallback') // "ok"
await firstOrDefault(Promise.reject(new Error('x')), 'fallback') // "fallback"

// combine them: recover a failed pipeline in one place
await firstOrDefault(chain(-1), 'no-receipt') // "no-receipt"
```

## What NOT to do

- Do **not** nest: `validate(value).then((v) => applyDiscount(v).then((d) => ...))`.
  Keep it flat — return `applyDiscount(v)` and add another `.then` after it.
- Do **not** forget to `return` inside a `.then` callback. If you write
  `.then((v) => { applyDiscount(v) })` (no return), the next step gets `undefined`.
- Do **not** wrap each step in its own `.catch` — a single `.catch` at the tail of the
  chain (or, for `firstOrDefault`, one `.catch` on the whole promise) is the point.
- Do **not** re-throw in `firstOrDefault`'s catch — return the fallback so it resolves.

## Feeds

**Feeds**: mid/02-fetch-with-timeout — races a fetch against a timeout and uses the same
`.then`/`.catch` recovery shape.

## Hints

<details>
<summary>Hint 1 — return, don't nest</summary>

`.then(cb)` produces a new promise that adopts whatever `cb` returns. If `cb` returns a
promise, the chain waits for it. So `validate(value).then((v) => applyDiscount(v))`
gives you a promise for the discounted value — add the next `.then` right after it,
at the same level.
</details>

<details>
<summary>Hint 2 — one catch for the whole chain</summary>

A rejection skips every following `.then` and runs the next `.catch`. That is why one
`.catch` can handle a failure from any step. In `chain` you do not even need a `.catch` —
just let the rejection propagate to the caller.
</details>

<details>
<summary>Hint 3 — firstOrDefault is just .catch</summary>

`promise.catch((err) => fallback)` returns a new promise: it fulfills with the original
value when `promise` fulfills, and fulfills with `fallback` when `promise` rejects.
That single line is the whole function.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/02-promise-chaining` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/02-promise-chaining` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
