# Solution notes — new, instanceof and prototypal inheritance from scratch

## Approach

**`instantiate`** — the whiteboard version of `new` is four steps:

```js
const instance = Object.create(Ctor.prototype)   // 1. link to the prototype
const result = Ctor.apply(instance, args)        // 2. run ctor with instance as this
return (result !== null &&                       // 3. object return overrides,
        (typeof result === 'object' ||           //    primitive return is ignored
         typeof result === 'function'))
  ? result
  : instance                                     // 4. otherwise the fresh instance
```

That version is worth knowing cold — but it *cannot* be the implementation, because
step 2 is a [[Call]], and class constructors carry an internal guard that throws
`TypeError: Class constructor X cannot be invoked without 'new'`. The only way to
trigger [[Construct]] from a function call is `Reflect.construct(Ctor, args)`, which
also implements steps 1, 3 and 4 natively (including the subtlety that a callable
return value counts as "object"). So the solution is `Reflect.construct` plus an
explicit `TypeError` for non-functions.

**`myInstanceOf`** — `OrdinaryHasInstance` by hand: validate the right-hand side
(callable, with an object-valued `.prototype` — an arrow function fails here, like
native), return `false` for any primitive left-hand side, then walk
`Object.getPrototypeOf` until `null`, comparing each link to `Ctor.prototype` by
identity. No recursion, no visited-set: the engine guarantees prototype chains are
acyclic (`Object.setPrototypeOf` throws on a cycle), so the walk always terminates.

**`createExtend`** — the pre-class pattern, split into what the helper owns and what
the caller owns. The helper owns *wiring*: `Child.prototype =
Object.create(Parent.prototype, { constructor: … })` and copying statics by
descriptor. The caller owns *construction*: `Parent.call(this, …)` inside `Child`'s
body, because only `Child` knows which arguments its parent needs — precisely what
`super(…)` later formalized.

## Key decisions & tradeoffs

- **Validation order in `myInstanceOf` mirrors the spec**: the RHS check runs before
  the LHS primitive check, so `myInstanceOf(5, {})` throws rather than returning
  `false` — identical to `5 instanceof {}`.
- **`Symbol.hasInstance` is deliberately not consulted.** The real operator first
  checks `Ctor[Symbol.hasInstance]` and only falls back to `OrdinaryHasInstance`.
  This exercise implements the fallback only, and a test pins the divergence: a
  class whose `static [Symbol.hasInstance]()` returns `true` fools `instanceof` but
  not the chain walk. Supporting it would be three lines — but then `myInstanceOf`
  would no longer demonstrate the chain walk, which is the point.
- **`Object.create` over `new Parent()`** in `extend`: the classic bug runs
  constructor logic at wiring time (side effects, required arguments missing) and
  bakes one instance's fields into the shared prototype, where they shadow nothing
  and leak everywhere. `Object.create` links without invoking.
- **`constructor` installed via descriptor**, not assignment: assignment would make
  it enumerable and show up in `Object.keys`/`for…in` over the prototype — the
  language defines it `{ writable: true, configurable: true, enumerable: false }`.
- **Statics copied by descriptor with `Reflect.ownKeys`** (string *and* symbol keys,
  getters preserved), skipping `prototype`/`name`/`length`, never overwriting a
  static `Child` defines itself. This is a *snapshot*, not live inheritance — see
  the probes below.

## Complexity

- `instantiate`: O(cost of the constructor); the wrapper adds O(1).
- `myInstanceOf`: O(depth of the prototype chain) — chains are short in practice
  (2–5 links).
- `extend`: O(number of Parent's own static keys); each instance later pays nothing
  extra — method lookup is the same chain walk it would be under `class`.

## What interviewers probe next

- *"Why does returning `this` explicitly from a constructor change nothing?"* —
  `this` is an object, so the "object return overrides" rule picks it — but it *is*
  the fresh instance, so the result is identical. Only returning a *different*
  object changes the outcome.
- *"How do `class` statics differ from your copied statics?"* — `class Child extends
  Parent` sets `Object.setPrototypeOf(Child, Parent)`: statics are *inherited live*
  (a static added to `Parent` later is visible through `Child`). Copying is a
  snapshot at wiring time. The fix in the pre-class world is the same
  `setPrototypeOf` trick — at the cost of `Child` no longer having
  `Function.prototype` as its direct prototype.
- *"What does your pattern lack that `super` provides?"* — Homing: `Parent.call(this)`
  hard-codes the parent, so re-parenting breaks bodies; `super` resolves through the
  method's [[HomeObject]]. Also `super.method()` in overrides — here you must write
  `Parent.prototype.method.call(this)` manually.
- *"When would `myInstanceOf` and `instanceof` disagree besides
  `Symbol.hasInstance`?"* — Cross-realm objects: an array from an iframe/worker
  realm has that realm's `Array.prototype`, so both return `false` against the local
  `Array` — which is why `Array.isArray` (brand check) exists and why
  `instanceof`-based type checks are a code smell at realm boundaries.
