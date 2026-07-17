# Solution notes — Accessor & Field Decorators

## Approach

Two different stage-3 decorator kinds, each matched to the member it decorates.

- **`@clamp(min, max)`** decorates an **auto-accessor**. The auto-accessor owns a
  hidden backing slot; the decorator receives `target = { get, set }` and returns a
  `ClassAccessorDecoratorResult` with its own `get`/`set`/`init`. `set` clamps then
  delegates to `target.set`; `get` reads back through `target.get`; `init` clamps the
  initial value so an out-of-range initializer (`brightness = 500`) is corrected to
  `100`. The clamp arithmetic lives in one helper reused by both `set` and `init`.
- **`@defaultValue(value)`** decorates a plain **field**. Field decorators receive
  `undefined` as their target and return an *initializer* `(initial) => newValue` that
  runs once per instance. When the field has no initializer the incoming value is
  `undefined`, so we substitute `value`; otherwise we pass the value through. The
  field is declared `theme!: string` — the `!` tells the compiler the decorator will
  assign it.

## Key decisions & tradeoffs

- **Delegate to `target.get`/`target.set`**: the auto-accessor manages its own
  storage; going through the provided accessors keeps the decorator storage-agnostic
  and composable with other accessor decorators. Reaching around to a private field
  would break that contract.
- **Clamp on `init` too**: without it, a class could be born out of range. Reusing
  the same `toRange` helper guarantees identical treatment for initial and assigned
  values.
- **Field decorator returns an initializer, not a value**: field decorators can't set
  the field directly; they transform the initial value per instance. Returning
  `(initial) => initial ?? value` is the idiomatic shape.
- **`undefined` check vs. `??`**: `initial === undefined ? value : initial` (or `??`)
  both work; be deliberate if `null` or falsy values should count as "provided".

## Complexity

- Every get/set/init is O(1).

## What interviewers probe next

- *"Why `accessor` instead of a plain field for `@clamp`?"* — Field decorators only
  transform the initial value; they can't intercept later assignments. Enforcing an
  invariant on *every* write needs a getter/setter pair, which `accessor` + an
  accessor decorator provides cleanly.
- *"Does `@defaultValue` override an explicit `undefined`?"* — Yes, because it can't
  distinguish "unset" from "explicitly undefined". If that matters, use a sentinel or
  a separate `@required` decorator.
- *"Order of `init` vs constructor assignments?"* — Field initializers (and their
  decorator transforms) run during instance construction, before the constructor body;
  a constructor assignment afterwards would win.
