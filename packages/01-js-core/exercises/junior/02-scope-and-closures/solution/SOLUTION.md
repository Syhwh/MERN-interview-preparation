# Solution notes — Scope and Closures

## Approach

- `makeCounter` declares `let count = start` and returns an inner function that mutates and
  returns it. The inner function **closes over** `count`, keeping it alive between calls.
  Each `makeCounter()` call runs the body afresh, so each counter has its own `count`.
- `once` keeps two private variables — a `called` flag and a `result` slot. The wrapper
  runs `fn` only while `called` is false, then flips the flag and caches the result. Using
  a boolean flag (not `result === undefined`) means a real `undefined` result is cached.
- `makeIndexReporters` pushes an arrow `() => i` per iteration of a `for (let i …)` loop.
  Because `let` gives each iteration a fresh binding, each closure captures its own `i`.

## Key decisions

- **State lives in the closure, not on the module.** A module-level `let count` shared by
  every counter would couple unrelated callers — the classic "why is my counter jumping?"
  bug. The variable must be declared *inside* the factory.
- **`let` vs `var` in the loop is the whole lesson of `makeIndexReporters`.** With `var`
  there is a single `i` shared by all closures; by the time any is called the loop has
  finished and `i === count`, so every function returns `count`. `let` blocks that by
  re-binding `i` each iteration.
- **`once` guards with a flag, not a value check.** `if (result === undefined)` would
  re-run `fn` whenever the first result was legitimately `undefined`.

## What interviewers probe next

- *"What is a closure?"* — A function together with the variables from the scope where it
  was defined. Those variables stay alive as long as the function does.
- *"Why do the two counters not interfere?"* — Each `makeCounter()` call creates a new
  `count` binding; the returned function closes over *that* one.
- *"Rewrite `makeIndexReporters` with `var` — what happens?"* — Every function returns
  `count`, because all of them close over the same, final `i`. `let` (or an IIFE, or
  `Array.from((_, i) => () => i)`) fixes it.
