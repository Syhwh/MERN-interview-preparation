# 12 — Generic Classes

**Difficulty**: Mid-Senior · **Time box**: 35 min · **Topics**: generic classes, type parameters, default type params, type guards, narrowing

## Statement

Generics on classes are how you build reusable containers that keep their element
types honest. You'll implement three small ones: a `Box<T>` you can `map` over, a
`Result<T, E>` success/failure type with a narrowing `isOk` guard, and a
`TypedMap<K, V>` wrapper that gives the native `Map` a clean, typed surface.

The signal here is idiomatic generic *usage* — `map` that changes the type
parameter, a type guard that actually narrows, sensible default type params — not
type-level wizardry.

```ts
new Box(3).map((n) => `#${n}`).get() // '#3'  (Box<number> -> Box<string>)

const r = Result.ok<number>(10)
if (r.isOk()) r.value // number — narrowed
```

## Requirements

1. `class Box<T>` — `constructor(value: T)`, `get(): T`, and
   `map<U>(fn: (value: T) => U): Box<U>` returning a **new** box.
2. `class Result<T, E = Error>`:
   - `static ok<T, E = Error>(value: T): Result<T, E>` and
     `static err<T = never, E = Error>(error: E): Result<T, E>`;
   - `isOk(): this is Ok<T, E>` and `isErr(): this is Err<T, E>` — type guards that
     narrow to expose `value` / `error` respectively;
   - `map<U>(fn: (value: T) => U): Result<U, E>` — maps success, passes failure
     through;
   - `unwrapOr(fallback: T): T` — the value on success, `fallback` on failure.
   - `Ok<T, E>` (with `value`) and `Err<T, E>` (with `error`) are the two arms.
3. `class TypedMap<K, V>` wrapping a `Map<K, V>`: `set(key, value): this` (chainable),
   `get(key): V | undefined`, `has(key): boolean`, `delete(key): boolean`,
   `size` getter, and `keys()`/`values()`/`entries()` returning arrays.

## Edge cases you must handle

- `Box.map` leaves the original box untouched (returns a new one).
- `Result.map` on a failure keeps the error and skips the function.
- `Result.err` carries its error value, readable after an `isOk` guard fails.
- `TypedMap.get` of a missing key → `undefined`.
- `TypedMap.delete` returns `true` only when the key existed.
- `TypedMap.set` returns `this` so calls chain.

## Constraints

- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- `isOk` must be a real type guard (`this is Ok<...>`), not a boolean check that
  fails to narrow.
- `TypedMap` wraps a `Map` — do not reimplement hashing over an array.

## Example

```ts
Result.ok<number>(4).map((n) => n + 1).unwrapOr(0) // 5
Result.err<number>(new Error('x')).unwrapOr(99)     // 99

const m = new TypedMap<string, number>()
m.set('a', 1).set('b', 2)
m.keys() // ['a', 'b']
```

## What a strong answer looks like

- `Box.map` returns a fresh `Box<U>` and never mutates — pure transformation.
- `Result` splits into `Ok`/`Err` arms so `isOk` narrows structurally; `map` and
  `unwrapOr` live where they belong instead of branching on a boolean flag.
- Default type params (`E = Error`, `T = never` on `err`) are chosen so the common
  call sites need no explicit arguments.
- `TypedMap` delegates to a private `Map` and exposes arrays from its iterators —
  no leaking of the underlying `Map` reference.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/12-generic-classes` — your
  implementation (`.test.ts` is behavioural; `.test-d.ts` typechecks inference).
- Tests import from `#ex/mid/12-generic-classes` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/12-generic-classes`
  verifies the reference.
