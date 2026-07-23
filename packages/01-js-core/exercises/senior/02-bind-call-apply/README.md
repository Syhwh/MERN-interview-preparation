# 02 — Reimplement call, apply and bind

**Difficulty**: Senior · **Time box**: 60 min · **Topics**: `this` binding, property lookup semantics, Symbol keys, `new.target`, prototypes

## Statement

A junior teammate asks you why `fn.call(obj)` changes what `this` is. The best answer
isn't a definition — it's showing that `call` is not magic: `this` is just the receiver
of a method call, and you can rebuild the entire `call`/`apply`/`bind` trio from that
one fact.

Implement `myCall`, `myApply`, and `myBind` from scratch. You may **not** invoke the
native `call`, `apply`, or `bind` on the target function — the whole point is to
reproduce their semantics using only property assignment and invocation. For `myCall`
and `myApply`, the classic technique is: attach the function to the receiver under a
**temporary symbol-keyed property**, invoke it as a method, then remove the property.

```js
myCall(fn, thisArg, ...args)      // like fn.call(thisArg, ...args)
myApply(fn, thisArg, argsArray)   // like fn.apply(thisArg, argsArray)
myBind(fn, thisArg, ...partial)   // like fn.bind(thisArg, ...partial)
```

`myBind` is where seniors get separated from mids: the bound function must support
partial application (later arguments append after the bound ones) **and** correct
`new` semantics — constructing the bound function ignores the bound `thisArg`,
constructs an instance of the *original* function, and `instanceof` works against the
original prototype.

## Requirements

1. `myCall(fn, thisArg, ...args)` invokes `fn` with `this === thisArg` (after the
   coercions in reqs 4–5) and the given arguments, returning `fn`'s return value.
2. `myApply(fn, thisArg, argsArray)` — same, but arguments come as one array (or
   array-like). `argsArray` of `null`/`undefined` means "no arguments".
3. `myBind(fn, thisArg, ...partial)` returns a new function. Calling it with `...later`
   invokes `fn` with the bound `thisArg` and arguments `[...partial, ...later]`.
4. `thisArg` of `null` or `undefined` → the function receives `globalThis`.
5. A **primitive** `thisArg` (number, string, boolean, symbol, bigint) is **boxed**:
   the function receives the object-wrapped primitive (e.g. a `Number` instance whose
   `valueOf()` is the original value) — matching sloppy-mode native semantics.
6. **`new` on a bound function**: `new Bound(...later)` ignores the bound `thisArg`,
   constructs an instance of the original `fn` with `[...partial, ...later]`, and the
   result satisfies `instance instanceof fn` with
   `Object.getPrototypeOf(instance) === fn.prototype`.
7. All three throw a `TypeError` when `fn` is not a function.

## Edge cases you must handle

- `thisArg` `null` / `undefined` → function sees `globalThis`
- Primitive `thisArg` → function sees the boxed wrapper (`typeof this === 'object'`,
  `this instanceof Number`, `this.valueOf()` recovers the primitive)
- The temporary property is **symbol-keyed and unique** — it must not collide with any
  existing property, and the receiver's own keys (string *and* symbol) must be
  byte-identical before and after the call
- Cleanup happens **even if `fn` throws** — no leftover property on the receiver
- `myApply` with an array-like (`{ length: 2, 0: 'a', 1: 'b' }`), and with
  `null`/`undefined` meaning zero args
- Binding an **already-bound** function: the innermost `thisArg` wins, partial
  argument lists compose left-to-right
- `new` on a bound **arrow function** (no `prototype`) → throws a `TypeError`, like
  native
- Constructing via the bound function must not touch the bound `thisArg` object

## Constraints

- No external libraries. Plain modern JS (ESM).
- **Never call `fn.call`, `fn.apply`, `fn.bind`, `Reflect.apply(fn, …)`, or
  `Function.prototype.{call,apply,bind}.call(fn, …)`** — invocation of the target must
  go through the temporary-property technique. (`Reflect.construct` is allowed inside
  `myBind` for the `new` path — plain invocation cannot construct classes.)
- `myBind` may use `myCall` internally — build the trio as a coherent unit, not three
  copies of the same trick.

## Example

```js
function greet(greeting, punct) {
  return `${greeting}, ${this.name}${punct}`
}

myCall(greet, { name: 'Ada' }, 'Hello', '!')      // 'Hello, Ada!'
myApply(greet, { name: 'Alan' }, ['Hi', '?'])     // 'Hi, Alan?'

const greetGrace = myBind(greet, { name: 'Grace' }, 'Hey')
greetGrace('...')                                  // 'Hey, Grace...'

function Point(x, y) { this.x = x; this.y = y }
const MakeX1 = myBind(Point, { ignored: true }, 1)
const p = new MakeX1(2)                            // thisArg ignored under `new`
p instanceof Point                                 // true — original prototype
```

## What a senior answer looks like

- One private helper turns `thisArg` into a receiver (`null`/`undefined` →
  `globalThis`, primitives → `Object(thisArg)`), used consistently by all three
- A fresh `Symbol()` per invocation makes collision *impossible by construction* —
  no name-probing loops
- `try`/`finally` around the invocation so the temp property is removed on the throw
  path too — and `Object.defineProperty` with `enumerable: false` so the function
  never observes the temp key while enumerating its own `this`
- `myBind` distinguishes call vs construct with `new.target`, and uses
  `Reflect.construct(fn, args)` on the construct path — explaining *why* a manual
  `Object.create` + invoke can't handle class constructors
- `myApply` normalizes array-likes once (`Array.from` / length walk) instead of
  assuming a real array
- Knows the deliberate divergence: native `call` in strict-mode functions does *not*
  box primitives; this implementation always boxes (the classic interview contract)

## Run

- `pnpm vitest run packages/01-js-core/exercises/senior/02-bind-call-apply` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/senior/02-bind-call-apply` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
