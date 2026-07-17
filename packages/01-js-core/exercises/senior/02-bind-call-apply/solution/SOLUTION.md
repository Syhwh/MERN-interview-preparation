# Solution notes — Reimplement call, apply and bind

## Approach

The insight that unlocks all three functions: **`this` is nothing more than the
receiver of a method call**. So `myCall` attaches `fn` to the receiver under a
fresh `Symbol()` key, invokes `receiver[key](...args)`, and removes the key in a
`finally`. Everything else is composition:

- **Receiver coercion** is one helper: `null`/`undefined` → `globalThis`, and
  `Object(thisArg)` handles the rest — it boxes primitives (`Object(42)` is a
  `Number` instance) and passes objects through unchanged. No type-by-type switch.
- **`myApply`** normalizes `argsArray` (`Array.from` handles both real arrays and
  `{ length, 0, 1, … }` array-likes) and delegates to `myCall`.
- **`myBind`** returns a closure over `(fn, thisArg, partial)`. On a plain call it
  concatenates `[...partial, ...later]` and delegates to `myCall`. `new.target`
  distinguishes construction: under `new`, the bound `thisArg` is ignored and
  `Reflect.construct(fn, args)` builds an instance of the *original* function.

Binding an already-bound function needs zero special-casing: the inner bound
function is itself a closure that ignores whatever `this` the outer one hands it,
so the innermost `thisArg` wins and partials compose left-to-right — exactly the
native semantics, for free.

## Key decisions & tradeoffs

- **Fresh `Symbol()` per invocation** makes key collision impossible by
  construction — no "probe until unused" loop, no reserved name that user code
  could trip over. `Object.defineProperty` with `enumerable: false` also keeps the
  temp key invisible to `Object.keys`/spread inside `fn`; `configurable: true` is
  required so `delete` works in the `finally`.
- **`try`/`finally`, not delete-after-return**: the receiver must be byte-identical
  after the call even when `fn` throws. This is the failure-path hygiene the tests
  check explicitly.
- **`Reflect.construct` on the `new` path** instead of the classic
  `Object.create(fn.prototype)` + invoke: class constructors throw on [[Call]], so
  the manual version can't construct them. Reflect.construct also gives native
  behavior free of charge — arrow functions (no `[[Construct]]`) throw `TypeError`,
  and a constructor returning an object overrides the instance.
- **Always boxing primitives** matches sloppy-mode native semantics (and the
  classic interview contract). Native `call` on a *strict-mode* function passes the
  primitive through unboxed — a deliberate, documented divergence.
- **Known limitations vs native bind** (worth volunteering): the bound function's
  `length`/`name` aren't adjusted (`bound f`, `fn.length - partial.length`), and a
  frozen/sealed receiver makes the temp-property trick throw where native `call`
  works. Both are inherent to the technique, not bugs in the composition.

## Complexity

- `myCall`/`myApply`: O(#args) per invocation (spread + one property
  define/delete — both O(1)).
- `myBind`: O(1) to bind; O(#partial + #later) per invocation for the concat.
- No retained state: the temp key is deleted before `myCall` returns, so nothing
  leaks on the receiver.

## What interviewers probe next

- *"What breaks if the receiver is frozen?"* — `Object.defineProperty` throws a
  `TypeError`, so `myCall` fails where native `call` succeeds. Native `call` never
  materializes a property; the temp-property trick fundamentally requires a
  writable receiver. `Reflect.apply` is the escape hatch if the constraint is
  lifted.
- *"Why `new.target` instead of `this instanceof bound`?"* — The `instanceof` trick
  (what pre-ES6 polyfills did) misfires when someone calls the bound function with
  a `this` that happens to inherit from `bound.prototype`, and it can't work at all
  here since we never give `bound` a meaningful prototype. `new.target` is the
  unambiguous construct-vs-call signal.
- *"Why does `new` on a bound function ignore `thisArg`?"* — Under construction the
  engine creates the instance; there is no caller-supplied `this` to honor. Native
  bound functions only carry `thisArg` for [[Call]]; [[Construct]] forwards to the
  target with the appended args.
- *"How would you make `instanceof boundFn` itself work like native?"* — Native
  bound functions delegate `OrdinaryHasInstance` to the target. Emulate by setting
  `bound.prototype = fn.prototype` (cheap, slightly leaky) or defining
  `Symbol.hasInstance` on `bound` to walk against `fn.prototype`.
