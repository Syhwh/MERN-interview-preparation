# 16 — Accessor & Field Decorators

**Difficulty**: Mid-Senior · **Time box**: 40 min · **Topics**: TC39 stage-3 auto-accessor decorators, field decorators, initializers

## Statement

Not every decorator wraps a method. Stage-3 also gives you **auto-accessor
decorators** (for `accessor x` fields) and **field decorators** (for plain fields).
You'll implement two: `@clamp(min, max)` keeps a numeric accessor inside a range on
every assignment (and on its initial value), and `@defaultValue(v)` fills in a field
that was initialised as `undefined`. They're applied to a given `Settings` class;
**your job is the decorators**.

```ts
class Settings {
  @clamp(0, 100) accessor volume = 50
  @defaultValue('dark') theme!: string
}
```

- An **auto-accessor decorator** receives `(target, context)` where `target` has
  `{ get, set }` and you return `{ get?, set?, init? }` (a
  `ClassAccessorDecoratorResult`). `init` transforms the initial value.
- A **field decorator** receives `(undefined, context)` and returns an initializer
  function `(initialValue) => newValue` that runs per instance.

## Requirements

1. `@clamp(min, max)` — an auto-accessor decorator whose `set` stores
   `Math.min(max, Math.max(min, value))`, whose `get` returns the stored value, and
   whose `init` clamps the initial value too (so an out-of-range initializer is
   corrected).
2. `@defaultValue(value)` — a field decorator returning an initializer that yields
   `value` when the field's initial value is `undefined`, otherwise passes it through.

## Edge cases you must handle

- Clamping applies on **every** assignment, not just the first.
- Exact boundary values (`0`, `100`) are preserved.
- An out-of-range **initial** value is clamped (`brightness = 500 → 100`).
- An in-range initial value is untouched (`volume = 50`).
- `@defaultValue` fills fields declared with `!` and no initializer.
- Two instances hold independent accessor state.

## Constraints

- **TC39 stage-3 decorators only** — `ClassAccessorDecoratorContext` and
  `ClassFieldDecoratorContext`. No legacy `experimentalDecorators`, no
  `reflect-metadata`.
- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- `@clamp` must go through the accessor's own `get`/`set` (`target.get`/`target.set`)
  — don't reach around the auto-accessor's private storage.

## Example

```ts
const s = new Settings()
s.volume = 200 // stored as 100
s.volume = -5  // stored as 0
s.brightness   // 100 (initial 500 clamped)
s.theme        // 'dark' (no initializer → default)
```

## What a strong answer looks like

- `@clamp` returns `{ get, set, init }`, delegating storage to the provided
  `target.get`/`target.set` rather than managing a field itself — the auto-accessor
  owns the backing slot.
- Clamping logic is written once and reused across `set` and `init`, so the initial
  value gets the same treatment as later assignments.
- `@defaultValue` returns an **initializer** (`(initial) => initial ?? value`) — it
  understands that field decorators transform the initial value, per instance, rather
  than mutating a shared field.
- The decorators are generic in `This` and preserve the field types; no `any`.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/16-accessor-and-field-decorators`
  — your implementation (`.test.ts` asserts clamping/defaults; `.test-d.ts` checks types).
- Tests import from `#ex/mid/16-accessor-and-field-decorators` — the alias resolves
  to `src/` (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/16-accessor-and-field-decorators`
  verifies the reference.
