# 05 — Currying & Partial Application

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: closures, function arity, higher-order functions, argument binding

## Statement

Functional utilities like `curry` and `partial` show up everywhere config-heavy code
lives: building reusable request helpers, adapting a generic function to a specific
callback shape, or pre-binding a logger's level. They all come down to one skill —
capturing some arguments now and the rest later, cleanly, with closures.

Implement three helpers that transform how a function receives its arguments.

## Requirements

1. `curry(fn)` — returns a curried version of `fn`. Its **arity** is `fn.length`.
   Calling the curried function collects arguments across one or more calls; once at
   least `arity` arguments have been gathered, `fn` is invoked with them and the result
   is returned. Before that, each call returns a new function awaiting more arguments.
   Arguments may arrive all at once, one at a time, or in any grouping.
2. `partial(fn, ...preset)` — returns a function that calls `fn` with `preset` arguments
   bound to the **front**, followed by whatever arguments the returned function receives.
3. `partialRight(fn, ...preset)` — returns a function that calls `fn` with the
   later-supplied arguments **first**, followed by the `preset` arguments at the **end**.

## Edge cases you must handle

- `curry`: all arguments supplied in a single call.
- `curry`: arguments supplied strictly one at a time.
- `curry`: arity 1 — the curried unary function invokes on its first call.
- `curry`: extra arguments beyond the arity are handled (the function still resolves).
- `partial` / `partialRight` with **zero** preset args behave like the original function.

### Defined behavior for tricky inputs (pinned)

- **`curry` reads arity from `fn.length`**, which excludes default-valued and rest
  parameters. `curry((a, b, c = 5) => a + b + c)` resolves after **two** args
  (`curried(1)(2)` → `8`); `curry((a, ...rest) => …)` resolves after **one** arg and any
  extras in that call flow into `rest`.
- **Arity 0 invokes immediately**: `curry(() => 42)` returns `42`, not a function.
- **Extra arguments are forwarded** to `fn` on the resolving call — they are not dropped by
  the curry machinery (`fn` itself decides whether to use them).
- **Intermediate partials are reusable and independent**: re-invoking a saved partial
  (`const a = curried(1); a(2)(3)` twice) yields the same result each time, and two branches
  off the same partial never share an accumulator.
- **`partialRight` ordering**: later-supplied args come first, then the presets in their
  original left-to-right order (`partialRight(f, 'y', 'z')('x')` → `f('x', 'y', 'z')`).

## Constraints

- No external libraries. Plain modern JS (ESM).
- Use closures, not global mutable state — separate curried functions never share args.

## Example

```js
const add3 = (a, b, c) => a + b + c
const curried = curry(add3)

curried(1)(2)(3)      // 6
curried(1, 2)(3)      // 6
curried(1, 2, 3)      // 6

const greet = (greeting, name) => `${greeting}, ${name}!`
partial(greet, 'Hello')('Ada')       // 'Hello, Ada!'
partialRight(greet, 'Ada')('Hello')  // 'Hello, Ada!'
```

## What a strong answer looks like

- `curry` reads arity from `fn.length` and accumulates with a recursive closure — each
  partial application returns a fresh function without mutating a shared array.
- No reliance on a magic sentinel; the "enough args yet?" test is a simple length check.
- `partial`/`partialRight` are one-liners built on rest/spread — `(...later) =>
  fn(...preset, ...later)` and its mirror — rather than `Function.prototype.bind`
  gymnastics.
- Recognizes that `partialRight` places preset args last, so later args slot in before them.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/05-currying-partial` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/05-currying-partial` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
