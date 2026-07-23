# 02 — Utility Types

**Difficulty**: Senior · **Time box**: 75 min · **Topics**: mapped types, conditional types, key remapping, homomorphic mapping, exactOptionalPropertyTypes

## Statement

Your platform team is tired of copy-pasted `DeepPartial` snippets from Stack Overflow
that mangle arrays into objects with numeric keys, turn `Date` into `{}`, and break the
moment `exactOptionalPropertyTypes` is switched on. You're writing the in-house
`type-utils` module — a small set of utility types with precisely specified behavior,
plus one runtime helper.

This is (almost) a **type-only exercise**: everything lives in the type system except
`exact`, a runtime identity function whose signature rejects excess properties.

```ts
type DeepPartial<T>       // recursive Partial with precise container rules
type DeepReadonly<T>      // recursive Readonly with precise container rules
type Mutable<T>           // strips readonly, shallow
type RequireAtLeastOne<T, K extends keyof T = keyof T>
type OptionalKeys<T>      // union of optional property names
type RequiredKeys<T>      // union of required property names
type Exact<T, Shape>      // resolves to T when T fits Shape exactly, otherwise never

function exact<Shape>(): <T extends Shape>(value: T & Exact<T, Shape>) => Shape
```

## Requirements

1. **`DeepPartial<T>`** — object properties become optional recursively. Containers
   have exact rules: arrays become `Array<DeepPartial<E>>` (elements recursed, the
   array itself is not `| undefined`-ed), tuples are preserved element-wise (same
   length, elements recursed, **not** made optional), functions, `Date`, `Map`/`Set`
   (and their readonly variants) are left untouched. Primitives pass through.
2. **`DeepReadonly<T>`** — `readonly` applied recursively: objects property-wise,
   arrays become `readonly E[]`, tuples become `readonly [...]` element-wise.
   Functions, `Date`, `Map`/`Set` are left untouched.
3. **`Mutable<T>`** — removes `readonly` from all properties, **shallow**; optionality
   is preserved.
4. **`RequireAtLeastOne<T, K>`** — the properties in `K` become "at least one must be
   present"; properties outside `K` keep their original modifiers. Defaults to
   `K = keyof T`.
5. **`OptionalKeys<T>` / `RequiredKeys<T>`** — the union of property names that are
   declared optional (`?`) / not optional. Under `exactOptionalPropertyTypes`, a
   required property typed `string | undefined` is **required** — these must classify
   by the `?` modifier, not by whether `undefined` is in the value type.
6. **`Exact<T, Shape>`** — `T` when `T` is assignable to `Shape` **and** has no keys
   beyond `keyof Shape`; otherwise `never`.
7. **`exact<Shape>()`** — returns an identity function that only accepts values fitting
   `Shape` exactly (uses `Exact` as the constraint). It must return the *same*
   reference it was given. This is the module's single runtime export.

## Edge cases you must handle

- `DeepPartial`: nested objects at ≥ 2 depth, arrays of objects, tuples of objects,
  `Date` / `Map` / `Set` / function properties untouched, primitives pass through
- `DeepReadonly`: tuples keep their tuple-ness (`readonly [A, B]`, not `readonly (A | B)[]`)
- `Mutable` keeps `?` while removing `readonly`
- `RequireAtLeastOne` with zero of the required keys → not assignable
- `OptionalKeys`/`RequiredKeys`: a required property typed `string | undefined` counts
  as required; `OptionalKeys<{}>` is `never`
- `Exact`: excess property → `never`; missing required property → `never`
- `exact()`: identity for objects and primitives

## Constraints

- No external libraries, no `any` anywhere.
- All type behavior must hold under this package's tsconfig
  (`exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`).
- `exact`'s excess-property rejection must work for *widened* values too (a variable
  with an extra property), not only for fresh object literals.

## Example

```ts
type Draft = DeepPartial<{ user: { name: string; tags: string[] }; at: Date }>
// { user?: { name?: string; tags?: string[] }; at?: Date }

type Notify = RequireAtLeastOne<{ email?: string; sms?: string; push?: string }, 'email' | 'sms'>
const ok: Notify = { sms: '+15550100' }
const nope: Notify = { push: 'token' } // ✗ compile error — neither email nor sms

const defineConfig = exact<{ port: number; host?: string }>()
defineConfig({ port: 8080 })              // ✓
defineConfig({ port: 8080, hots: 'x' })   // ✗ compile error — excess (typo'd) key
```

## What a senior answer looks like

- Knows what makes a mapped type **homomorphic** and uses it: `{ [K in keyof T]... }`
  preserves `?`/`readonly` modifiers and maps arrays/tuples element-wise for free
- Orders conditional branches deliberately (functions/`Date`/`Map`/`Set` checked
  *before* the generic object branch — everything is an object to `keyof`)
- Uses `(...args: never[]) => unknown` (not `Function`, not `any`) to match every
  callable soundly
- Detects optionality with the `{} extends Pick<T, K>` probe and can explain why
  checking `undefined extends T[K]` is wrong under `exactOptionalPropertyTypes`
- Builds `RequireAtLeastOne` as a distributed union (`{ [P in K]: ... }[K]`) rather
  than hand-writing combinations, and uses `-?` so optional source keys don't leak
  `undefined` into the union
- Knows `Exact` can't be a plain type alias check at use sites — it needs a generic
  function boundary to bite, which is what `exact()` provides

## Run

- `pnpm vitest run packages/03-typescript/exercises/senior/02-utility-types` — runs the
  runtime tests (`test/utility-types.test.ts`) and the type-level tests
  (`test/utility-types.test-d.ts`, where the real assertions live); both import your
  code via the `#ex/02-utility-types` alias.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/senior/02-utility-types`
  verifies the reference (the alias flips to `solution/`).
