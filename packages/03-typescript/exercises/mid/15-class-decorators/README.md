# 15 — Class Decorators

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: TC39 stage-3 class decorators, `Object.seal`, `addInitializer`, registries

## Statement

Class decorators let you augment a class *as a whole* — hardening it, tagging it with
metadata, or wiring it into a registry — without touching its body. You'll implement
three **TC39 stage-3 class decorators**: `@sealed` freezes the shape of the class,
`@withVersion('2.1')` attaches a static version, and `@register(registry)` enrols the
class in a lookup map. The decorated classes are given; **your job is the decorators**.

Stage-3 class decorators receive `(target, context)` where `target` is the class and
`context` is a `ClassDecoratorContext` (with `context.name` and
`context.addInitializer`, whose callback runs with `this` bound to the class).

## Requirements

1. `@sealed` — `Object.seal`s both the class constructor **and** its `prototype`, so
   no new static or prototype members can be added.
2. `@withVersion(version: string)` — a decorator **factory** that adds a static
   `version` property equal to the argument. The class declares
   `declare static readonly version: string`; your decorator supplies the runtime
   value (use `context.addInitializer` + `Object.defineProperty`, non-writable).
3. `@register(map: Map<string, Ctor>)` — a decorator factory that stores the class in
   `map` keyed by `context.name`.

## Edge cases you must handle

- A sealed class still constructs and its methods work; only extension is blocked
  (`Object.isSealed` / `Object.isExtensible` reflect it).
- `version` is present, equal to the argument, and **not writable**.
- The registry holds the actual class constructor, keyed by its name, and the class
  can be constructed back out of the registry.

## Constraints

- **TC39 stage-3 decorators only** — the `ClassDecoratorContext` kind. No legacy
  `experimentalDecorators`, no `reflect-metadata`.
- No external libraries. Strict TS: no `any` in your logic beyond the standard
  constructor bound `new (...args: any[]) => object` (`Ctor`).
- `@withVersion` and `@register` are **factories** (they take an argument and return
  the decorator); `@sealed` is a plain decorator.

## Example

```ts
@sealed class Point { /* ... */ }
Object.isSealed(Point) // true

@withVersion('2.1') class ApiClient { declare static readonly version: string }
ApiClient.version // '2.1'

const registry = new Map()
@register(registry) class UserModel { constructor(public id: string) {} }
registry.get('UserModel') // UserModel
```

## What a strong answer looks like

- `@sealed` seals both the constructor and the prototype — sealing only one leaves a
  hole (statics or instance-shared members still mutable) — and does it from an
  initializer, so the decorator runtime's post-decoration metadata write still
  succeeds (sealing synchronously would break it).
- `@withVersion` uses `context.addInitializer` (so `this` is the class) rather than
  trying to return a subclass; `version` is defined non-writable to honour `readonly`.
- `@register` reads `context.name` instead of hardcoding — one decorator serves any
  class.
- The generic `<T extends Ctor>` signature and `void` return keep each decorated
  class's type intact; no `any` leaks past the constructor bound.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/15-class-decorators` — your
  implementation (`.test.ts` asserts runtime behaviour; `.test-d.ts` checks types).
- Tests import from `#ex/mid/15-class-decorators` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/15-class-decorators`
  verifies the reference.
