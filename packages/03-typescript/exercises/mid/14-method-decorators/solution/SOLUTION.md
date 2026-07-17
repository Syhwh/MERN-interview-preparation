# Solution notes — Method Decorators

## Approach

All three are **TC39 stage-3 method decorators**: they receive the original method
and a `ClassMethodDecoratorContext`, and return a replacement function. The shared
shape is `function (this: This, ...args: Args): Return` — a real function expression
(not an arrow) so `this` binds to the instance at call time, and the original is
always reached via `target.call(this, ...args)`.

- **`@logged`** reads the method name once from `context.name`, then on each call
  pushes `{ method, args }` and delegates. Reading the name at decoration time (not
  per call) keeps the hot path minimal.
- **`@measure`** brackets the call with `performance.now()` and records the delta.
  Tests assert a record *fired* with a numeric `ms` — never a specific millisecond
  value — so the suite is deterministic regardless of machine speed.
- **`@memoize`** holds a `WeakMap<This, Map<key, Return>>`: one cache per instance,
  keyed by the first argument. `WeakMap` keying by `this` means caches are
  independent per instance and get collected with their instance — no leak.

## Key decisions & tradeoffs

- **Function expression, not arrow**: an arrow would capture the surrounding `this`
  (undefined) instead of the instance. The tests prove forwarding by having `square`
  mutate `this.squareComputations`.
- **`WeakMap` per-instance cache vs. a single shared `Map`**: a shared map would make
  two calculators share cached squares and would pin every `this`/key forever. The
  `WeakMap` keeps instances independent and lets the cache die with the instance.
- **Key = first argument only**: matches the contract. For multi-arg memoization
  you'd need a composite key (serialise args, or a nested map) and a strategy for
  reference-typed args — called out below.
- **Generics threaded through** (`<This, Args extends unknown[], Return>`) so the
  decorator is type-preserving: the wrapped method keeps its exact signature with no
  `any` at the boundary.

## Complexity

- `@logged`/`@measure`: O(1) overhead per call. `@memoize`: O(1) amortised lookup;
  a hit skips the underlying computation entirely.

## What interviewers probe next

- *"Memoize by more than the first arg?"* — Build a composite key: a stable
  serialisation for primitives, or a nested `Map`/tuple key. Reference args need an
  identity or structural strategy; naive `JSON.stringify` breaks on cycles/order.
- *"When is the cache invalidated?"* — Never here; add a `clear()`/TTL or a
  `context.addInitializer` hook if inputs can change meaning over time.
- *"Why `context.name` and not a hardcoded string?"* — The decorator is reusable
  across methods; the context supplies the name, `kind`, `static`, and
  `addInitializer` so one decorator serves many methods.
- *"Decorator order if you stack them?"* — Stage-3 decorators apply bottom-up
  (closest to the method first); the outermost wraps last and runs first.
