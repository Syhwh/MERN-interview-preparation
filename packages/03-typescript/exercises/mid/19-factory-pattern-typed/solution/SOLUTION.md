# Solution notes — Typed Factory Pattern

## Approach

The discriminated `ShapeSpec` is the contract. `createShape` switches on `spec.kind`
with **no `default` clause**, so inside each `case` the spec is narrowed (a `'circle'`
spec exposes `radius`, a `'rect'` spec exposes `w`/`h`) and — because the switch is
exhaustive — TypeScript would flag a newly added kind as an unhandled path. Each
branch constructs the concrete `Circle`/`Rect`, which are private implementation
details behind the `Shape` interface.

`ShapeFactory<K>` uses `Extract<ShapeSpec, { kind: K }>` to give each factory a spec
argument narrowed to its own kind. The `ShapeRegistry` stores factories in a
`Map<kind, (spec: ShapeSpec) => Shape>`; the map value type has to erase the per-kind
narrowing (a map value can't depend on its key), so `register` restores it with a
**single documented cast** at that boundary. `create` looks up by `spec.kind` and
throws loudly if nothing is registered.

## Key decisions & tradeoffs

- **Exhaustive switch, no `default`**: the compiler proves every kind is handled and
  narrows each branch. A `default` would swallow that safety and let a missing kind
  slip through at runtime.
- **`Circle`/`Rect` private, `Shape` public**: callers depend on behaviour, not
  concrete classes — you can swap implementations without breaking them.
- **One cast at `register`**: the erasure is unavoidable when storing heterogeneous
  factories in one map. Confining the cast to `register` (never the public types)
  keeps the surface honest — `create`'s callers still get full `ShapeSpec` checking.
- **`create` throws on unknown kind**: a registry miss is a programming error, not a
  recoverable absence, so throwing beats returning `undefined` here.
- **`register` returns `this`**: fluent setup (`.register(...).register(...)`).

## Complexity

- `createShape`: O(1). `register`/`create`: O(1) map operations.

## What interviewers probe next

- *"How does the compiler enforce exhaustiveness?"* — With no `default`, the value
  after the switch is `never`; add an `assertNever(spec)` helper to turn a missing
  kind into a compile error explicitly.
- *"Why the cast in `register`?"* — A `Map` value type is fixed, but each factory
  wants a *narrowed* spec. TypeScript can't express "the value's spec type depends on
  the key" without heavier machinery, so a localized cast at the typed boundary is the
  pragmatic call.
- *"`createShape` vs the registry — when each?"* — `createShape` is a closed factory
  (all kinds known here); the registry is open/extensible (callers add or override
  factories at runtime), at the cost of the internal erasure.
- *"Adding a `triangle` kind?"* — Extend the union; `createShape`'s switch fails to
  compile until you handle it — exactly the nudge you want.
