# 01 — Callbacks to Promises

**Difficulty**: junior · **Time box**: 20 min · **Topics**: promises, `new Promise`, resolve/reject, setTimeout, callbacks

## Statement

A `Promise` is an object you build with `new Promise((resolve, reject) => ...)`. You
call `resolve(value)` to make it fulfill and `reject(error)` to make it fail. This
exercise is the very first step: constructing promises by hand — wrapping a timer, and
wrapping an old-style callback API — before you ever reach for `async`/`await`.

Implement two functions:

- `wait(ms)` — returns a `Promise` that fulfills (with `undefined`) after `ms`
  milliseconds.
- `promisify(fn)` — takes a node-style function `fn(cb)` whose only argument is a
  callback `(err, result) => ...`, and returns a **new function** that, when called,
  returns a `Promise`.

## Signatures

```js
wait(ms: number): Promise<void>
promisify(fn: (cb: (err, result) => void) => void): () => Promise<T>
```

## Requirements

1. `wait(ms)` returns a `Promise` that fulfills after `ms` ms. Use `setTimeout`. Each
   call is independent.
2. `promisify(fn)` returns a function. Calling that function returns a `Promise` that:
   - **rejects** with `err` if the callback is called with a truthy `err`;
   - otherwise **resolves** with `result`.
3. `promisify` throws a `TypeError` synchronously if `fn` is not a function.
4. `promisify` must not call `fn` until the returned wrapper is invoked.
5. Every wrapper invocation calls `fn` again and returns a fresh promise for that
   invocation's result.

## Constraints

- No external libraries. Plain modern JS (ESM). Do not use `util.promisify`.
- Build the promises with `new Promise(...)` — do not use `async`/`await` here (that
  comes in exercise 03). The point is to see `resolve`/`reject` directly.
- The junior version of `promisify` takes **no extra arguments** and does not forward
  `this` — that is the mid version (see **Feeds**).

## Example

```js
// wait — resolves after the delay
await wait(1000) // pauses ~1s, resolves undefined

// promisify — bridge a callback API into a promise
const readValue = (cb) => cb(null, 42) // success: err is null
const value = await promisify(readValue)() // 42

const readBroken = (cb) => cb(new Error('nope')) // failure: truthy err
await promisify(readBroken)() // rejects with Error('nope')

promisify('not a function') // throws TypeError synchronously
```

## What NOT to do

- Do **not** return the raw value from `wait` — return a `Promise`, not the number.
- Do **not** call `resolve` AND `reject` for the same outcome. On a truthy `err`, reject
  and stop; otherwise resolve. A promise only settles once.
- Do **not** call `fn` inside `promisify` itself — call it inside the returned wrapper,
  so nothing runs until the wrapper is invoked.
- Do **not** treat every callback call as success. `err` first: check it before resolving.

## Feeds

**Feeds**: mid/01-promisify — the mid version adds argument forwarding, `this` binding,
and `promisifyAll`.

## Hints

<details>
<summary>Hint 1 — the shape of a hand-built promise</summary>

`new Promise((resolve, reject) => { ... })` runs the executor **immediately**. Whatever
you eventually pass to `resolve(...)` becomes the fulfilled value; `reject(...)` makes it
fail. For `wait`, the only thing that needs to happen later is the resolve.
</details>

<details>
<summary>Hint 2 — wiring setTimeout into wait</summary>

`setTimeout(callback, ms)` runs `callback` after `ms`. You want the callback to be
`resolve`. `setTimeout(resolve, ms)` is enough — you do not need to pass a value.
</details>

<details>
<summary>Hint 3 — the error-first callback convention</summary>

Node callbacks are `(err, result)`. Inside your executor, pass `fn` a callback that
checks `err` first: `if (err) reject(err); else resolve(result)`. Return that promise
from the wrapper function so each call starts a fresh one.
</details>

## Run

- `pnpm vitest run packages/02-js-async/exercises/junior/01-callbacks-to-promises` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/junior/01-callbacks-to-promises` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
