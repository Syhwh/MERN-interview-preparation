# Solution notes — Inheritance and super: Shapes

## Approach

`Shape` is an **abstract base**: it defines the contract (`area()`) and one shared
behavior expressed purely in terms of that contract (`describe()`). The base `area()`
throws `'not implemented'` so that any subclass which forgets to override it fails loudly
instead of silently returning a bogus default.

`describe()` lives **only** on `Shape`. Because it calls `this.area()`, JavaScript's
dynamic dispatch resolves `area` on the actual instance at call time — a `Circle` gets
the circle formula, a `Rectangle` gets the rectangle formula — with zero duplication.
This is the payoff of the "write the template once, fill in the hole per subclass"
structure (the template-method pattern).

Each subclass constructor calls `super('circle' | 'rectangle')` first (mandatory before
touching `this`), which runs `Shape`'s constructor and sets `this.name`. Then it stores
its own dimensions.

`Shape.largest` is a single-pass reduce with a strict `>` comparison, so the first shape
wins any tie, and an empty input naturally yields `undefined` (the initial `best`).

## Key decisions & tradeoffs

- **Throwing base `area()` vs returning `0`**: throwing surfaces a missing override at the
  first call. A `0` default would let a broken subclass masquerade as a valid one.
- **`describe()` on the base only**: the test asserts `Circle.prototype` does not own
  `describe`. Duplicating it per subclass would work but defeats the entire point of
  inheritance and drifts out of sync.
- **`largest` via reduce, not sort**: O(n) beats O(n log n), and a manual scan with `>`
  makes the tie-break explicit. Sorting then taking `[0]` is easy to get wrong on ties
  and does more work.
- **`radius ** 2` and `Math.PI`**: direct and readable; no need for a helper.

## Complexity

- `area`, `describe`: O(1).
- `Shape.largest`: O(n), single pass, O(1) extra space.

## What interviewers probe next

- *"How does `describe()` know which `area()` to call?"* — Dynamic dispatch: `this.area()`
  is resolved on the runtime prototype of the instance, not lexically on `Shape`.
- *"Why call `super()` before `this`?"* — In a derived constructor `this` is
  uninitialized until `super()` runs; touching it earlier throws a `ReferenceError`.
- *"How would you truly enforce abstractness?"* — Guard in the base constructor:
  `if (new.target === Shape) throw`. JS has no `abstract` keyword, so `new.target` is the
  idiomatic check.
- *"What if `largest` gets a non-Shape?"* — It would throw when calling `.area()`; you'd
  add a type guard or document the precondition depending on the trust boundary.
