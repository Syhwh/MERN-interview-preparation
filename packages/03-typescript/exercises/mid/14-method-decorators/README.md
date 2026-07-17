# 14 — Method Decorators

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: TC39 stage-3 decorators, method wrapping, `this` forwarding, memoization

## Statement

Cross-cutting concerns — logging, timing, caching — don't belong scattered through
business logic. You'll implement three **TC39 stage-3 method decorators** that wrap a
method transparently: `@logged` records each call, `@measure` records how long it
took, and `@memoize` caches results by first argument. They're applied to a given
`Calculator` class; the class is fixed — **your job is the decorators**.

```ts
class Calculator {
  @logged add(a: number, b: number) { return a + b }
  @measure multiply(a: number, b: number) { return a * b }
  @memoize square(n: number) { /* expensive */ return n * n }
}
```

Stage-3 method decorators receive `(target, context)` where `target` is the original
method and `context` is a `ClassMethodDecoratorContext`. Return a replacement
function to wrap behaviour — and preserve `this`.

## Requirements

1. `@logged` — pushes `{ method, args }` onto `instrumentation.calls` on every call,
   then delegates to the original method and returns its result unchanged.
   `method` is the method name from `context.name`.
2. `@measure` — times the call and pushes `{ method, ms }` onto
   `instrumentation.measures`; returns the original result. Use `performance.now()`.
3. `@memoize` — caches the return value keyed by the **first argument**, **per
   instance** (two `Calculator`s have independent caches). A cache hit must not call
   the underlying method again.
4. All three must forward `this` and the full argument list to the original method,
   and must preserve the method's type signature.

## Edge cases you must handle

- `@memoize` caches are per-instance, not shared across instances.
- A cache hit does not re-run the method (observable via `squareComputations`).
- Decorated methods still see the correct `this` (the method mutates instance state).
- `@logged` records calls in order; each call is one record.
- The three decorators do not interfere with one another across methods.

## Constraints

- **TC39 stage-3 decorators only** — the `ClassMethodDecoratorContext` kind. No
  legacy `experimentalDecorators`, no `reflect-metadata`.
- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- `@memoize` must not leak memory across instances — key the cache by the instance
  (a `WeakMap` is the natural choice).

## Example

```ts
const calc = new Calculator()
calc.add(2, 3)                     // 5; instrumentation.calls = [{ method: 'add', args: [2, 3] }]
calc.square(4)                     // 16; computed
calc.square(4)                     // 16; cached — squareComputations stays 1
```

## What a strong answer looks like

- Each decorator returns a `function (this: This, ...args: Args)` — a real function,
  not an arrow — so `this` binds to the instance at call time.
- `@memoize` keys its per-instance cache with a `WeakMap<This, Map<...>>`, so caches
  don't leak and instances stay independent.
- The generic signature `<This, Args extends unknown[], Return>` threads through, so
  the wrapped method keeps its exact type — no `any` at the decoration boundary.
- The original method is always called via `target.call(this, ...args)`; results and
  arguments pass through untouched.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/14-method-decorators` — your
  implementation (`.test.ts` asserts wrapping behaviour; `.test-d.ts` checks that
  signatures are preserved).
- Tests import from `#ex/mid/14-method-decorators` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/14-method-decorators`
  verifies the reference.
