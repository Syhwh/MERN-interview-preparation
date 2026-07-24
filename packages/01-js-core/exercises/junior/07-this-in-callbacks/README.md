# 07 — This in Callbacks

**Difficulty**: junior · **Time box**: 30 min · **Topics**: this binding, losing/keeping this, closures, Function.prototype.bind, callbacks

## Statement

`this` in JavaScript is decided by **how a function is called**, not where it is defined. A
method works fine as `obj.method()`, but the instant you detach it — `const m = obj.method`,
or pass it as an event handler / `setTimeout` / `arr.forEach` callback — the call no longer
goes "through" `obj`, so `this` is no longer `obj`. In a module (strict mode) `this` becomes
`undefined`, and `this.something` throws. This is the single most common "why is `this`
undefined?" bug.

This exercise has two parts. First, build a counter whose method survives being detached.
Then, write the utility that retrofits an existing object's methods so *they* survive too.

## Signatures

```js
makeTimer()                 // → { n, tick } — tick() increments n, returns it, and keeps
                            //   working even when pulled off the object
bindAll(obj, methodNames)   // → obj, with each named method bound to obj in place;
                            //   throws TypeError if a name is not a function
```

## Requirements

1. `makeTimer()` returns an object with a numeric `n` starting at `0` and a `tick()` method.
   Each `tick()` increments the count and returns the new value; `obj.n` stays in sync.
2. `tick` must keep working when **detached** — `const { tick } = makeTimer(); tick()` must
   still count, and `setTimeout(t.tick)` / `arr.forEach(t.tick)` must not throw. So `tick`
   must **not** depend on `this`.
3. Each timer is independent — two timers keep separate counts.
4. `bindAll(obj, methodNames)` replaces each `obj[name]` with a version permanently bound to
   `obj`, editing `obj` **in place** and returning that same `obj`.
5. After `bindAll`, a bound method keeps its receiver when detached — `const { inc } = obj;
   inc()` still updates `obj`.
6. `bindAll` throws a **`TypeError`** if any listed name is not a function on `obj` (missing,
   or a non-function value).

## Edge cases you must handle

- `tick` called after being destructured off the object (no receiver).
- `tick` passed straight to `forEach` / `setTimeout` as a callback.
- Two independent timers not sharing state.
- `bindAll` with a name whose value is a non-function (e.g. a number) → `TypeError`.
- `bindAll` with a name that does not exist on the object → `TypeError`.

## Constraints

- `makeTimer`'s `tick` must not rely on `this` (that is what breaks on detachment). Capture
  the object in the closure and reach for it directly.
- `bindAll` mutates the object in place and returns the **same reference** — it does not
  return a copy.
- No external libraries. Plain modern JS (ESM).

## Example

```js
const t = makeTimer()
t.tick()                 // → 1
t.tick()                 // → 2
const { tick } = t       // detach it
tick()                   // → 3   (still works — no `this` needed)
t.n                      // → 3

const counter = {
  count: 0,
  inc() { this.count += 1; return this.count },
}
bindAll(counter, ['inc'])
const { inc } = counter  // detach it
inc(); inc()
counter.count            // → 2   (bound: `this` is still `counter`)

bindAll({ a: 1 }, ['a']) // throws TypeError — `a` is not a function
```

## What NOT to do

- Don't write `tick()` as `this.n += 1` — it throws (`this` is `undefined`) the moment the
  method is detached, which is exactly the scenario being tested.
- Don't return a fresh object from `bindAll` — it must bind in place and return the input.
- Don't swallow the error type: a non-function name must throw a `TypeError` specifically,
  not a plain `Error` or a silent skip.
- Don't reach for a library (`_.bindAll`) — `Function.prototype.bind` is the whole tool.

## Hints

<details>
<summary>Hint 1 — why detaching breaks `this`</summary>

`this` is set by the call site. `obj.tick()` calls "through" `obj`, so `this === obj`. But
`const f = obj.tick; f()` is a plain call with no receiver, so `this` is `undefined` in a
module. Anything that reads `this.n` then throws.
</details>

<details>
<summary>Hint 2 — make `tick` not care about `this`</summary>

Inside `makeTimer`, put the object in a local variable and have `tick` reference *that*
variable, not `this`:

```js
const timer = { n: 0, tick() { timer.n += 1; return timer.n } }
return timer
```

`timer` is captured by closure, so `tick` reaches the same object however it is called.
</details>

<details>
<summary>Hint 3 — `bind` pins the receiver</summary>

`fn.bind(obj)` returns a new function whose `this` is permanently `obj`, no matter how it is
later called. Overwrite each method with its bound copy: `obj[name] = obj[name].bind(obj)`.
Check `typeof obj[name] === 'function'` first and `throw new TypeError(...)` if not.
</details>

## Feeds

**Feeds**: mid/11-classes-basics

## Run

- `pnpm vitest run packages/01-js-core/exercises/junior/07-this-in-callbacks` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/01-js-core/exercises/junior/07-this-in-callbacks` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/01-js-core typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
