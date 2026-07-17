# 18 — Generic Constraints

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: generic constraints, `extends`, intersection types, default type parameters

## Statement

Generic constraints are how you promise the compiler "whatever `T` is, it at least
has these properties" — and get autocomplete, safety, and good errors in return.
You'll write two constrained helpers and one constrained class: `merge` (returns the
**intersection** of its inputs), `pluckById` (works over any array of id-bearing
items), and `Repository<T extends Identifiable = Identifiable>` (a store with a
**default** type parameter).

```ts
merge({ a: 1 }, { b: 'x' })         // { a: number } & { b: string }
pluckById([{ id: 'u1', name: 'Ada' }], 'u1') // the matching item
new Repository()                    // Repository<Identifiable>
```

## Requirements

1. `interface Identifiable { id: string }`.
2. `merge<T extends object, U extends object>(a: T, b: U): T & U` — a **shallow**
   merge into a fresh object; keys in `b` win on conflict; inputs are not mutated.
3. `pluckById<T extends Identifiable>(items: readonly T[], id: string): T | undefined`
   — the first item whose `id` matches, else `undefined`.
4. `class Repository<T extends Identifiable = Identifiable>` with `add(item): void`,
   `get(id): T | undefined`, `remove(id): boolean`, and `list(): T[]`
   (insertion order).

## Edge cases you must handle

- `merge` does not mutate `a` or `b`.
- `merge` conflict resolution: the second argument wins.
- `pluckById` over an empty array → `undefined`.
- `Repository.remove` returns `true` only when it removed something.
- `Repository.add` with an existing id replaces in place.
- `Repository` is usable with **no** type argument (defaults to `Identifiable`).

## Constraints

- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- Constraints must actually constrain: `merge` rejects non-objects, `pluckById` and
  `Repository` reject types without an `id` (verified by `@ts-expect-error`).
- `merge` returns a **new** object (fresh target) — no mutation of inputs.

## Example

```ts
merge({ x: 1, y: 1 }, { y: 2 }) // { x: 1, y: 2 }

const repo = new Repository<{ id: string; name: string }>()
repo.add({ id: 'u1', name: 'Ada' })
repo.get('u1') // { id: 'u1', name: 'Ada' }
```

## What a strong answer looks like

- `merge` builds a fresh object (`Object.assign({}, a, b)` or a spread) so inputs are
  never mutated, and its return type is the honest intersection `T & U`.
- Constraints are minimal but real: `extends object` / `extends Identifiable` — enough
  to guarantee the operations, nothing more, so callers stay flexible.
- The default type parameter (`= Identifiable`) makes `new Repository()` ergonomic
  while still allowing a precise `Repository<User>`.
- `pluckById` takes a `readonly T[]` — it only reads, so it advertises that.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/18-generic-constraints` — your
  implementation (`.test.ts` is behavioural; `.test-d.ts` checks the constraints).
- Tests import from `#ex/mid/18-generic-constraints` — the alias resolves to `src/`
  (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/18-generic-constraints`
  verifies the reference.
