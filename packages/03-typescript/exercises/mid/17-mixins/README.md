# 17 — Mixins

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: TypeScript mixin pattern, class expressions, generic constructors, composition

## Statement

Mixins let you compose reusable slices of behaviour onto a class without deep
inheritance chains. In TypeScript the pattern is a function that takes a base
constructor and returns a **subclass expression** adding members. You'll write two —
`Timestamped` (adds `createdAt` + `age`) and `Serializable` (adds `toJSON`) — and
compose them onto a base `Entity`.

```ts
const FullEntity = Serializable(Timestamped(Entity))
const e = new FullEntity('u1')
e.id         // 'u1'   (from Entity)
e.createdAt  // Date   (from Timestamped)
e.toJSON()   // string (from Serializable)
```

## Requirements

1. `type Constructor<T = object> = new (...args: any[]) => T` — the mixin bound.
2. `Timestamped(Base)` — returns `class extends Base` adding:
   - `readonly createdAt: Date` (set at construction time);
   - `age(now: Date = new Date()): number` — milliseconds between `createdAt` and
     `now`.
3. `Serializable(Base)` — returns `class extends Base` adding
   `toJSON(): string` that `JSON.stringify`s the instance's own enumerable properties.
4. `Entity` base with `constructor(public id: string)`, plus the composed exports
   `TimestampedEntity`, `SerializableEntity`, and `FullEntity =
   Serializable(Timestamped(Entity))`.

## Edge cases you must handle

- A composed instance is still `instanceof` the base class.
- `age` measures against the instance's own `createdAt` (deterministic when `now` is
  passed).
- `toJSON` on the fully composed class includes both base (`id`) and mixin
  (`createdAt`) fields.
- Two instances keep independent state.
- The base class itself does **not** gain the mixin members (only the composed
  classes do).

## Constraints

- No external libraries. Strict TS: no `any` beyond the standard mixin constructor
  bound `new (...args: any[]) => T`.
- Mixins must be composable (`Serializable(Timestamped(Entity))`), and constructor
  arguments must forward to the base.

## Example

```ts
const e = new TimestampedEntity('e1')
const later = new Date(e.createdAt.getTime() + 5000)
e.age(later) // 5000

JSON.parse(new SerializableEntity('e2').toJSON()) // { id: 'e2' }
```

## What a strong answer looks like

- The mixin is a generic function `<TBase extends Constructor>(Base: TBase)` returning
  an anonymous `class extends Base` — so the return type carries both base and added
  members and the composition typechecks.
- Constructor arguments forward automatically (no hand-written constructor needed);
  `new FullEntity('u1')` reaches `Entity`'s constructor.
- `age` reads the instance's own `createdAt`; `toJSON` spreads `this` rather than
  hardcoding field names, so it serialises whatever the composed instance owns.
- The `any[]` in `Constructor` is confined to the bound — the public instance types
  stay precise.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/17-mixins` — your
  implementation (`.test.ts` is behavioural; `.test-d.ts` checks composed members).
- Tests import from `#ex/mid/17-mixins` — the alias resolves to `src/` (or
  `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/17-mixins`
  verifies the reference.
