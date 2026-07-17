# 19 — Typed Factory Pattern

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: discriminated unions, factory pattern, `Extract`, narrowing, registries

## Statement

A factory turns a **specification** into an object. When the spec is a discriminated
union, the compiler can guarantee that each `kind` carries exactly the right fields —
and reject the wrong ones at the call site. You'll build `createShape`, which maps a
`ShapeSpec` to a `Shape`, and a `ShapeRegistry` that dispatches to per-kind factories
whose spec argument is narrowed by `kind`.

```ts
createShape({ kind: 'circle', radius: 2 }).area() // ~12.57
createShape({ kind: 'circle', w: 3, h: 4 })       // compile error — circles have no w/h
```

## Requirements

1. `type ShapeSpec = { kind: 'circle'; radius: number } | { kind: 'rect'; w: number; h: number }`.
2. `interface Shape { readonly kind: ShapeSpec['kind']; area(): number; perimeter(): number }`.
3. `createShape(spec: ShapeSpec): Shape` — an exhaustive switch on `kind`; each branch
   sees the narrowed spec and builds the matching shape:
   - circle: `area = πr²`, `perimeter = 2πr`;
   - rect: `area = w·h`, `perimeter = 2(w+h)`.
4. `type ShapeFactory<K extends ShapeSpec['kind']> = (spec: Extract<ShapeSpec, { kind: K }>) => Shape`.
5. `class ShapeRegistry` with:
   - `register<K extends ShapeSpec['kind']>(kind: K, factory: ShapeFactory<K>): this`
     — the factory's `spec` parameter is narrowed to that kind; chainable;
   - `create(spec: ShapeSpec): Shape` — dispatches to the registered factory, throwing
     if none is registered for `spec.kind`.

## Edge cases you must handle

- `createShape` is exhaustive over the union (adding a kind should surface a
  compile error).
- `ShapeRegistry.create` throws for an unregistered kind.
- A registry can override a kind with a custom factory.
- A zero-radius circle has zero area and perimeter.
- `register` returns the registry so calls chain.

## Constraints

- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- Passing fields that don't belong to a `kind` must be a compile error (verified by
  `@ts-expect-error`).
- If erasing the per-kind narrowing for storage needs a cast, confine it to **one**
  documented boundary (inside `register`).

## Example

```ts
const registry = new ShapeRegistry()
  .register('circle', (spec) => createShape(spec)) // spec: { kind: 'circle'; radius: number }
  .register('rect', (spec) => createShape(spec))   // spec: { kind: 'rect'; w: number; h: number }

registry.create({ kind: 'rect', w: 2, h: 5 }).area() // 10
```

## What a strong answer looks like

- `createShape` switches on the discriminant with **no `default`**, so each branch is
  narrowed and the compiler flags a missing kind — exhaustiveness for free.
- `ShapeFactory<K>` uses `Extract<ShapeSpec, { kind: K }>` so a factory registered for
  `'circle'` only ever sees a circle spec.
- The registry's internal map erases the per-kind types; the single cast that restores
  them lives at the `register` boundary and is documented — no `any` on the surface.
- `create` fails loudly (throws) on an unknown kind rather than returning `undefined`.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/19-factory-pattern-typed` — your
  implementation (`.test.ts` is behavioural; `.test-d.ts` checks the narrowing).
- Tests import from `#ex/mid/19-factory-pattern-typed` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/19-factory-pattern-typed`
  verifies the reference.
