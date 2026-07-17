# 11 — Classes & Interfaces

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: interfaces, generics, abstract classes, `implements`, protected members

## Statement

You are laying down the persistence layer for a service. The shape of storage is
expressed as an **interface** (`Repository<T>`), the shared service behaviour as an
**abstract class** (`BaseService<T>`), and the concrete store as a class that
`implements` the interface. This is the everyday OO backbone of a TypeScript app —
the interview signal is whether you wire generics, `implements`, and abstract hooks
together idiomatically rather than by hand-rolling each layer.

```ts
const repo = new InMemoryUserRepo()
repo.save({ id: 'u1', name: 'Ada', email: 'ada@calc.io' })
const service = new UserService(repo)
service.describeAll() // ['Ada <ada@calc.io>']
```

## Requirements

1. `interface Repository<T extends { id: string }>` with `getById(id): T | undefined`,
   `save(item): void`, `delete(id): boolean`, and `all(): T[]` (insertion order).
2. `abstract class BaseService<T extends { id: string }>` — constructed with a
   `Repository<T>`, exposing:
   - `getOrThrow(id): T` — returns the entity or throws `Error(notFoundMessage(id))`;
   - `count(): number` — number of stored entities;
   - `describeAll(): string[]` — every entity run through the abstract hook;
   - `protected abstract describe(item: T): string` — the subclass hook;
   - `protected notFoundMessage(id): string` — overridable default message.
3. `class InMemoryUserRepo implements Repository<User>` where
   `User = { id: string; name: string; email: string }`.
4. `class UserService extends BaseService<User>` implementing `describe` as
   `` `${name} <${email}>` `` and overriding `notFoundMessage` to
   `` `No user with id "${id}"` ``.

## Edge cases you must handle

- `getById` of a missing id → `undefined` (not a throw).
- `delete` reports `true` only when it actually removed something.
- `save` with an existing id replaces in place (no duplicate in `all()`).
- `getOrThrow` on a missing id throws with the subclass's message.
- Two repositories keep fully independent state.
- `describeAll` on an empty repository is `[]`.

## Constraints

- No external libraries. Strict TS: no `any`, no `@ts-ignore`.
- Use `override` where you override a base member (the config enforces it).
- Storage should give O(1) id lookup — reach for a `Map`, not array scans.

## Example

```ts
const repo = new InMemoryUserRepo()
repo.save({ id: 'u1', name: 'Ada', email: 'ada@calc.io' })
repo.getById('u1')          // { id: 'u1', name: 'Ada', email: 'ada@calc.io' }
repo.delete('u1')           // true
repo.delete('u1')           // false
new UserService(repo).getOrThrow('u1') // throws: No user with id "u1"
```

## What a strong answer looks like

- The interface constraint `T extends { id: string }` flows through `BaseService`
  and `Repository` — no re-declaring the id bound at every layer.
- `InMemoryUserRepo` backs onto a `Map` (O(1) lookup, insertion-ordered `all()`),
  not an array it scans.
- `BaseService` owns the shared logic once; the only thing subclasses supply is the
  abstract `describe` hook, with `notFoundMessage` overridable for message shape.
- `override` is used deliberately, private state is `#private`, and the public
  surface leaks nothing it doesn't have to.

## Run

- `pnpm vitest run packages/03-typescript/exercises/mid/11-classes-and-interfaces` —
  your implementation (`.test.ts` is behavioural; `.test-d.ts` typechecks conformance).
- Tests import from `#ex/mid/11-classes-and-interfaces` — the alias resolves to
  `src/` (or `solution/` for the reference run). Never import `../src` directly.
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/03-typescript/exercises/mid/11-classes-and-interfaces`
  verifies the reference.
