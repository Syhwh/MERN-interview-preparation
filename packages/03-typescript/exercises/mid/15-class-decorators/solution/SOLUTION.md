# Solution notes — Class Decorators

## Approach

Three **TC39 stage-3 class decorators**, each returning `void` so the class type is
preserved.

- **`@sealed`** `Object.seal`s both `target` (the constructor — blocks new statics)
  and `target.prototype` (blocks new shared members). Sealing only one is a common
  half-measure that leaves the other mutable. It seals from inside
  `context.addInitializer` rather than synchronously: the stage-3 decorator runtime
  still writes `Symbol.metadata` onto the class *after* decorators return, and
  sealing the constructor early would make that write throw. Initializers run after
  the class is fully wired, so sealing there is safe.
- **`@withVersion(version)`** is a factory. Because a class decorator can't easily
  *return* a class with an extra static and keep good types, it uses
  `context.addInitializer`, whose callback runs after the class is defined with
  `this` bound to the class. There it `Object.defineProperty`s `version`
  non-writable, matching the `declare static readonly version` the class advertises.
- **`@register(map)`** is a factory that stores `target` in the supplied map under
  `context.name` — no hardcoded name, so it works for any class.

## Key decisions & tradeoffs

- **`declare static readonly version` + runtime `defineProperty`**: this is the clean
  way to marry the *type* (declared on the class) with the *value* (provided by the
  decorator). `declare` emits no field, so `defineProperty` has a clear slot; the
  non-writable descriptor honours `readonly` at runtime too.
- **`addInitializer` over returning a subclass**: returning `class extends target`
  would work at runtime but muddies the class identity and static typing. The
  initializer keeps `Point`/`ApiClient` as themselves.
- **`Ctor = new (...args: any[]) => object`**: the `any[]` here is the idiomatic
  constructor bound — `unknown[]` would reject classes with typed constructors
  (parameter contravariance). It's confined to the type bound, never the logic.
- **Registry keyed by `context.name`**: decouples the decorator from any single
  class; the map is injected so the caller owns the registry's lifetime.

## Complexity

- All three are O(1) at decoration time; zero per-instance cost.

## What interviewers probe next

- *"Why seal both constructor and prototype?"* — Statics live on the constructor;
  shared methods/fields on the prototype. Sealing one still lets the other grow.
- *"`seal` vs `freeze` vs `preventExtensions`?"* — `preventExtensions` blocks adds
  only; `seal` also makes existing props non-configurable; `freeze` additionally
  makes them non-writable. `seal` fits "no new members, existing behaviour intact".
- *"How would you make a decorator that adds *typed* members?"* — Stage-3 class
  decorators can't widen the class's static type from the return value cleanly; the
  `declare` + runtime-define split (used here) is the pragmatic answer, or a
  builder/factory function instead of a decorator.
