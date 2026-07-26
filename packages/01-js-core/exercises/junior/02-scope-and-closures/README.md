# 02 — Scope and Closures

**Difficulty**: junior · **Time box**: 20 min · **Topics**: closures, encapsulated state, `let`/`const` block scope, run-once

## Statement

A **closure** is a function bundled with the variables from the scope where it was
defined. Those variables stay alive as long as the function does — which is how JavaScript
hides state without a class. This exercise is three small factories that each rely on a
closure holding some private value.

The tricky part is *which* scope the state lives in. State declared inside the factory is
private to each instance; state declared once at the module level is shared by everyone —
usually a bug. And the loop-variable case (`let` vs `var`) trips up almost everyone once.

## Signatures

```js
makeCounter(start = 0)   // → () => number   (each call returns the next count)
once(fn)                 // → wrapper that runs fn at most once, caching its result
makeIndexReporters(count) // → Array<() => number>  (the i-th function returns i)
```

## Constraints

- **No shared module-level state.** Each `makeCounter()` (and each factory call) must
  produce a fully independent instance; two counters must never affect each other.
- `once` must call `fn` **at most once**, forward the *first* call's arguments to `fn`, and
  return the cached result on every later call — even when that result is `undefined`.
  Later arguments are ignored. The first invocation attempt consumes the call even when
  `fn` throws; it must not be retried.
- `makeIndexReporters` must make each returned function report its **own** index, not the
  final loop value.
- Inputs may be assumed valid: `start` is a finite number, `fn` is callable, and `count` is
  a non-negative integer. Input validation is intentionally outside this closure exercise.
- No external libraries. Plain modern JS (ESM).

## Example

```js
const next = makeCounter()
next() // → 1
next() // → 2
const other = makeCounter()
other() // → 1   (independent — the first counter is at 2)

const init = once(() => { console.log('run'); return 42 })
init() // logs 'run', → 42
init() // → 42   (no log — fn was not called again)

const reporters = makeIndexReporters(3)
reporters.map((fn) => fn()) // → [0, 1, 2]
```

## What NOT to do

- Don't put `count` in a module-level variable — every counter would share it.
- Don't guard `once` with `if (result === undefined)`; a real `undefined` first result
  would make `fn` run again. Use a boolean `called` flag.
- Don't declare the loop variable with `var` in `makeIndexReporters` — every function would
  return `count`. Use `let`.
- Don't reach for a class or a library; a plain closure is the point.

## Hints

<details>
<summary>Hint 1 — where does the private state go?</summary>

Declare the variable *inside* the factory function, before returning the inner function.
The inner function closes over it, and each call to the factory makes a brand-new one.
</details>

<details>
<summary>Hint 2 — once needs two variables</summary>

Keep a `called` boolean and a `result` slot in the closure. Run `fn` and set both only
while `called` is `false`; afterwards just return `result`.
</details>

<details>
<summary>Hint 3 — the loop-variable trap</summary>

`for (var i …)` creates ONE `i` shared by every closure, so they all see the final value.
`for (let i …)` creates a fresh `i` each iteration, so each closure captures its own.
</details>

## Feeds

**Feeds**: mid/04-closures-and-factories

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/02-scope-and-closures` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/02-scope-and-closures` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
