# Solution notes — Mixins

## Approach

A mixin here is a generic function `<TBase extends Constructor>(Base: TBase)` that
returns an anonymous `class extends Base`. Because the return is a class *expression*
extending the passed-in `TBase`, TypeScript infers a type that carries **both** the
base's instance members and the newly added ones — which is what makes
`Serializable(Timestamped(Entity))` typecheck and expose `id`, `createdAt`, `age`,
and `toJSON` together.

- **`Timestamped`** adds a `readonly createdAt` field (stamped at construction) and
  `age(now)`, which subtracts `createdAt` from `now`. Passing `now` explicitly keeps
  tests deterministic; defaulting to `new Date()` keeps the ergonomic call working.
- **`Serializable`** adds `toJSON()` that spreads `this` — so it serialises whatever
  own enumerable properties the composed instance actually has, base fields included,
  rather than hardcoding names.
- Constructor arguments forward automatically: the mixin classes declare no
  constructor, so the default derived constructor passes `...args` to `super`, and
  `new FullEntity('u1')` reaches `Entity`'s constructor.

## Key decisions & tradeoffs

- **`any[]` in `Constructor`**: the mixin bound must accept classes with *any*
  constructor signature, and parameter contravariance means `unknown[]` would reject
  `Entity`'s `(id: string)` constructor. The `any` is confined to the bound; instance
  types stay precise.
- **Spread `this` in `toJSON`**: works with `useDefineForClassFields` (own enumerable
  fields), and stays correct as the composition grows. The tradeoff is it only sees
  own enumerable data properties — getters/methods are excluded, which is usually what
  you want for serialisation.
- **Composition order**: `Serializable(Timestamped(Entity))` reads outside-in; each
  layer only needs the layer beneath to be a `Constructor`, so order is flexible.
- **Anonymous class expressions**: naming them isn't required; the inferred type is
  what matters. Named expressions can aid stack traces if you prefer.

## Complexity

- All operations are O(1) except `toJSON`, which is O(k) in the number of own
  enumerable fields.

## What interviewers probe next

- *"Why not just deep inheritance?"* — Mixins compose orthogonal concerns without a
  single-inheritance bottleneck or a brittle base-class hierarchy; you pick the slices
  a class needs.
- *"How do mixin fields interact with the constructor?"* — Field initializers run
  during construction after `super()`; if a mixin needs constructor args it must
  declare a constructor and call `super(...args)` — a common source of ordering bugs.
- *"`toJSON` and `JSON.stringify`?"* — Returning a *string* from `toJSON` is unusual;
  `JSON.stringify` actually calls a `toJSON` that returns a *value*. Here the method
  intentionally returns the serialised string; discuss the difference if pressed.
- *"Can mixins add statics or require members?"* — Yes: statics live on the returned
  constructor; abstract requirements can be expressed by constraining `TBase` to a
  constructor whose instances satisfy an interface.
