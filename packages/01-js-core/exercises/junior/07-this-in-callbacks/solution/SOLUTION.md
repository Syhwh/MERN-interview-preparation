# Solution notes — This in Callbacks

## Approach

Two complementary takes on the same problem — keeping a method's receiver when it is
detached from its object.

- `makeTimer` **avoids `this` entirely**: `tick` closes over the local `timer` variable and
  mutates `timer.n`. Because the reference comes from the closure, not the call site, the
  function reaches the same object however it is invoked — detached, in `forEach`, in
  `setTimeout`.
- `bindAll` **pins `this` with `bind`**: for each listed name it validates the value is a
  function, then overwrites `obj[name]` with `obj[name].bind(obj)`. `bind` returns a new
  function whose `this` is permanently the object, so later detachment cannot change it. It
  mutates in place and returns the same `obj`; a non-function name throws a `TypeError`.

## Key decisions

- **Closure vs `bind` are the two idiomatic fixes.** `makeTimer` shows the closure form
  (natural when you own the object at creation time); `bindAll` shows the `bind` form
  (natural when retrofitting an object you were handed). Both defeat the same failure —
  `this` decided by the call site.
- **`this` is set by the call site, not the definition.** `obj.tick()` sets `this = obj`;
  `const f = obj.tick; f()` sets `this = undefined` (strict mode / modules). That is why a
  `this.n += 1` method silently breaks on detachment. Neither solution reads `this` on a
  path that can be detached.
- **`bindAll` throws `TypeError`, not a bare `Error`.** "Called with the wrong type" is
  precisely what `TypeError` signals, and it matches how the language itself reports calling
  a non-function. Validating up front turns a confusing later `undefined is not a function`
  into a clear message at the point of misuse.
- **In-place mutation, same reference returned.** Callers expect `bindAll(obj, [...])` to
  fix `obj` itself (and often ignore the return), so returning a copy would silently leave
  the original unbound.

## Complexity

`makeTimer` is O(1). `bindAll` is O(m) in the number of method names — one bind per name.

## What interviewers probe next

- *"Arrow function vs `bind` for fixing `this`?"* — An arrow method captures `this`
  lexically (from where it is defined), so `tick: () => this.n` would capture the *module's*
  `this`, not the object — wrong here. The closure-over-`timer` and `bind` approaches both
  target the object explicitly. Arrows shine for callbacks *inside* a method
  (`arr.map(x => this.f(x))`).
- *"What does `bind` actually return?"* — A brand-new exotic function with `this` (and
  optionally leading args) fixed; calling, `call`, or `apply` on it cannot re-point `this`.
- *"Why did React class components need `this.handleClick = this.handleClick.bind(this)`?"* —
  Same bug: JSX passes the method as a detached callback, so without binding `this` is
  `undefined` when the handler fires. `bindAll` is essentially that pattern generalized.
