# Solution notes — Classes & Interfaces

## Approach

Three layers, each pulling its weight:

- **`Repository<T extends { id: string }>`** is a pure interface — the contract a
  store must satisfy, with no implementation opinion. The `id` bound is declared
  once, here, and reused by everything generic over `T`.
- **`BaseService<T>`** is abstract: it owns the logic that every service shares
  (`getOrThrow`, `count`, `describeAll`) expressed against the `Repository<T>`
  interface, and declares one `protected abstract describe` hook plus an overridable
  `notFoundMessage`. It never needs to know the concrete storage.
- **`InMemoryUserRepo`** implements the interface over a `Map<string, User>`, giving
  O(1) `getById`/`delete` and insertion-ordered `all()` for free.
- **`UserService`** fills in the two hooks and nothing else.

## Key decisions & tradeoffs

- **`Map` over an array**: `getById` and `delete` are O(1), `save` replaces in place
  (so `all()` never duplicates), and `Map` iteration is insertion-ordered — exactly
  the contract. An array would make every lookup O(n) and duplicate on re-save.
- **Abstract hook vs. constructor callback**: `describe` as a `protected abstract`
  method keeps the subclass relationship explicit and lets `describeAll` call it
  polymorphically; passing a formatter function would work but loses the "this is
  the extension point" clarity an abstract method advertises.
- **`notFoundMessage` protected + overridable**: the base gives a sane default; a
  subclass tunes the message without touching `getOrThrow`'s control flow.
- **`#store` private field**: the storage is an implementation detail; nothing
  outside the class can reach past `Repository`'s four methods.

## Complexity

- `getById`, `save`, `delete`: O(1). `all`, `count`, `describeAll`: O(n).

## What interviewers probe next

- *"Why an interface for `Repository` but an abstract class for `BaseService`?"* —
  Interfaces describe a shape with zero runtime footprint and support multiple
  implementations; abstract classes carry shared *implementation* plus enforced
  hooks. `Repository` has no shared behaviour to give; `BaseService` does.
- *"How would you add `update(id, patch)`?"* — Add it to the interface (breaking all
  implementors intentionally) or to `BaseService` in terms of `getById`+`save`;
  discuss where the responsibility belongs.
- *"What if two entities share an id?"* — `Map` makes the last `save` win; if ids
  must be unique-on-insert, `save` should reject or `add`/`update` should split.
