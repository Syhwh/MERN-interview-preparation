# 12 — Inheritance and super: Shapes

**Difficulty**: Mid-Senior · **Time box**: 30 min · **Topics**: class inheritance, `super`, method overriding, polymorphism, abstract base

## Statement

A small geometry toolkit is the cleanest way to show you understand inheritance: a base
`Shape` defines the *contract* (every shape has an `area`) and a shared behavior that is
written **once** in terms of that contract (`describe`). Concrete shapes fill in the
missing piece. Nothing in the base needs to know how a circle or rectangle computes its
area — that's the point.

Implement an abstract `Shape` base class and two concrete subclasses, `Circle` and
`Rectangle`.

## Requirements

1. `Shape` is constructed with a `name` (`new Shape(name)`), stored as `this.name`.
2. `Shape.prototype.area()` is abstract — calling it directly throws
   `Error('not implemented')`. Subclasses must override it.
3. `Shape.prototype.describe()` returns the string
   `` `${this.name} with area ${this.area().toFixed(2)}` `` — it is written once on the
   base and works for any subclass via its overridden `area()`.
4. `class Circle extends Shape` takes a `radius`, calls `super('circle')`, and overrides
   `area()` to return `Math.PI * radius ** 2`.
5. `class Rectangle extends Shape` takes `width` and `height`, calls
   `super('rectangle')`, and overrides `area()` to return `width * height`.
6. `static Shape.largest(shapes)` returns the shape with the greatest `area()`. On a tie,
   return the **first** such shape. An empty array returns `undefined`.

## Edge cases you must handle

- Calling `new Shape('x').area()` throws `'not implemented'`; `new Shape('x').describe()`
  propagates that same throw (no fabricated default like `0`).
- A `Circle` / `Rectangle` instance is `instanceof` **both** its own class and `Shape`.
- `describe()` on a subclass uses the overridden `area()` (polymorphism), and is defined
  **only** on `Shape.prototype`, never copied onto a subclass prototype.
- `super(...)` wires up `this.name` on the subclass instance.
- A zero-size shape (`new Circle(0)`, `new Rectangle(0, 5)`) has area `0`.
- `Shape.largest([])` is `undefined`; ties resolve to the first shape; comparison is by
  `area()` across mixed subclass types.

## Constraints

- No external libraries. Plain modern JS (ESM).
- `describe()` must be defined **only** on `Shape` — do not copy it into the subclasses.
- Subclasses must call `super(...)` before using `this`.

## Example

```js
const c = new Circle(2)
const r = new Rectangle(3, 4)

c.area()        // 12.566370614359172
r.area()        // 12
c.describe()    // 'circle with area 12.57'
r.describe()    // 'rectangle with area 12.00'

c instanceof Circle // true
c instanceof Shape  // true

Shape.largest([c, r]) // c  (area ≈ 12.57 > 12)
```

## What a strong answer looks like

- Writes `describe()` exactly once on `Shape`, in terms of `this.area()`, and lets
  dynamic dispatch route to the subclass override — no duplication.
- Throws from the base `area()` so an un-overridden subclass fails loudly rather than
  returning a wrong default like `0`.
- Calls `super(name)` first in each subclass constructor, then stores the shape-specific
  fields.
- Implements `largest` as a single-pass reduce that keeps the first winner on ties,
  rather than sorting (which is O(n log n) and can lose the tie-break).
- Understands that `instanceof` walks the prototype chain, so a `Circle` is a `Shape`.

## Run

- `pnpm vitest run packages/01-js-core/exercises/mid/12-inheritance-and-super` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/mid/12-inheritance-and-super` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
