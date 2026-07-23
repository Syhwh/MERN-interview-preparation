# 03 — new, instanceof and prototypal inheritance from scratch

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: prototype chain, `new` semantics, `Reflect.construct`, constructor return values, pre-class inheritance

## Statement

Your team inherited a pre-ES6 codebase full of constructor functions, hand-wired
prototype chains, and the occasional `Child.prototype = new Parent()` bug. Before you
touch it, you need to prove you understand what `new`, `instanceof`, and "extends"
actually *do* — by rebuilding all three.

Implement three functions:

```js
instantiate(Ctor, ...args)   // the `new` operator, as a function
myInstanceOf(value, Ctor)    // `value instanceof Ctor`, walking the chain by hand
createExtend(Parent)         // returns extend(Child) — pre-class inheritance wiring
```

`createExtend(Parent)` returns a helper `extend(Child)` that wires the classic
pre-class inheritance pattern and returns `Child`. The contract of that pattern:

```js
function Animal(name) { this.name = name }
Animal.prototype.describe = function () { return `I am ${this.name}` }
Animal.isAnimal = (x) => x instanceof Animal            // a static

function Dog(name, breed) {
  Animal.call(this, name)   // YOU call the parent constructor explicitly —
  this.breed = breed        // extend() wires prototypes, not construction
}
const extend = createExtend(Animal)
extend(Dog)                                             // wire BEFORE adding methods
Dog.prototype.bark = function () { return 'woof' }      // then add own methods

const rex = new Dog('Rex', 'lab')
rex.describe()              // 'I am Rex'   — inherited through the chain
rex instanceof Animal       // true
Dog.isAnimal(rex)           // true         — statics were copied
```

## Requirements

1. `instantiate(Ctor, ...args)` reproduces `new Ctor(...args)`:
   - the instance's prototype is `Ctor.prototype`
   - if the constructor returns an **object**, that object is the result (the
     fresh instance is discarded); returning a **primitive** is ignored
   - **class constructors work** (they throw when called without `new` — see
     Constraints)
   - throws `TypeError` if `Ctor` is not a function.
2. `myInstanceOf(value, Ctor)` reproduces `value instanceof Ctor` **without using
   `instanceof`**, by walking the prototype chain with `Object.getPrototypeOf`:
   - throws `TypeError` if `Ctor` is not callable, or if `Ctor.prototype` is not an
     object (e.g. an arrow function)
   - primitives return `false` (no auto-boxing), but boxed wrappers
     (`new Number(5)`) resolve through their real chain
   - `Symbol.hasInstance` is **not** consulted — this is `OrdinaryHasInstance` only
     (a deliberate, documented divergence from the operator).
3. `createExtend(Parent)` returns `extend(Child)`, which:
   - makes `Child.prototype` an object whose prototype is `Parent.prototype`
     (instances see parent methods through the chain — **no** `new Parent()` call)
   - sets `Child.prototype.constructor` back to `Child`, **non-enumerable**
   - copies Parent's own **static** properties onto `Child` (skipping
     `prototype`/`name`/`length`), without overwriting statics `Child` already has
   - returns `Child` (chainable); throws `TypeError` if either side is not a function.

## Edge cases you must handle

- `instantiate`: constructor returns an object → that object wins, prototype linkage
  of the discarded instance is irrelevant
- `instantiate`: constructor returns a primitive (string/number) → ignored, the fresh
  instance is returned
- `instantiate`: `class` constructors construct correctly (must not [[Call]] them)
- `instantiate` / `myInstanceOf` / `createExtend`: non-function input → `TypeError`
- `myInstanceOf`: `Object.create(null)` values have no chain → `false`, no crash
- `myInstanceOf`: primitives (`5`, `'x'`) → `false`; boxed (`new Number(5)`) → `true`
- `myInstanceOf`: arrow function as `Ctor` (no `.prototype`) → `TypeError`
- `myInstanceOf`: a `Ctor` with a custom `Symbol.hasInstance` is ignored — the chain
  walk decides
- `extend`: `Parent.prototype` is not mutated when methods are later added to
  `Child.prototype`
- `extend`: the `constructor` property is correct and non-enumerable
- `extend`: grandchild chains (`extend` applied twice) resolve methods and
  `instanceof` at every level

## Constraints

- No external libraries. Plain modern JS (ESM).
- `myInstanceOf` must not use the `instanceof` operator (nor
  `Symbol.hasInstance` dispatch) — walk the chain manually.
- `createExtend` must not invoke `Parent` to build the prototype
  (`Child.prototype = new Parent()` is the classic bug: it runs constructor logic at
  wiring time and bakes one instance's state into the shared prototype).
- `instantiate` may use `Reflect.construct` — in fact it must, to support classes.
  Explain the manual `Object.create` version and why it falls short in SOLUTION.md.

## Example

```js
function Pair(a, b) { this.a = a; this.b = b }
const p = instantiate(Pair, 1, 2)          // { a: 1, b: 2 }
Object.getPrototypeOf(p) === Pair.prototype // true
myInstanceOf(p, Pair)                       // true
myInstanceOf(p, Array)                      // false

function Weird() { return { hijacked: true } }
instantiate(Weird).hijacked                 // true — object return wins
```

## What a senior answer looks like

- `instantiate` is `Reflect.construct` plus validation — and the candidate can
  *whiteboard* the manual algorithm (`Object.create(Ctor.prototype)`, invoke with the
  instance as `this`, return object-or-instance) and articulate exactly why it cannot
  construct classes
- `myInstanceOf` validates the right-hand side *before* touching the left (matching
  the operator's own order), and the walk is a simple `while` over
  `Object.getPrototypeOf` — no recursion, no visited-set theatrics (prototype chains
  cannot cycle)
- Knows `typeof value !== 'object' && typeof value !== 'function'` is the precise
  "primitive" test — and that `null` needs its own check
- `extend` uses `Object.create(Parent.prototype)` + a property *descriptor* for
  `constructor` (non-enumerable, like the language does) rather than plain assignment
- Statics copied with `Object.getOwnPropertyDescriptor`/`defineProperty` so getters
  survive, skipping function plumbing keys (`prototype`, `name`, `length`)
- Can name what the pattern still lacks vs `class`: no `super`, statics are copied
  (snapshot) rather than inherited through `Object.setPrototypeOf(Child, Parent)`

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/03-new-and-prototypes` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/03-new-and-prototypes` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
