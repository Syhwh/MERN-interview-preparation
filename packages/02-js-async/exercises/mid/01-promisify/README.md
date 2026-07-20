# 01 — Promisify

**Difficulty**: Mid-Senior · **Time box**: 25 min · **Topics**: promises, callbacks, `this` binding, adapters

## Statement

Half of Node's standard library still speaks the error-first callback dialect:
`fn(...args, (err, result) => ...)`. You want to `await` these APIs, so you need a
small adapter that turns any error-first function into a promise-returning one — the
same job `util.promisify` does.

Implement `promisify(fn)` and `promisifyAll(obj)`.

## Requirements

1. `promisify(fn)` returns a function that, when called, returns a `Promise`. It calls
   `fn` with the original arguments plus an appended `(err, result)` callback.
   - A **truthy** `err` rejects the promise with that error.
   - Otherwise the promise resolves with the single `result` argument.
2. The returned wrapper forwards `this` from the call site to `fn`.
3. `promisify` throws a `TypeError` synchronously if `fn` is not a function.
4. `promisifyAll(obj)` returns a **new** object that carries over every own property of
   `obj` and adds a `<name>Async` twin for every own **function** property. Each twin is
   the promisified version of that method.
5. `promisifyAll` must not mutate the source object, and must not add twins for
   non-function properties.

## Edge cases you must handle

- Error-first callback fires with an error → the twin rejects (Error or non-Error value).
- A **falsy** error (`0`, `''`, `false`, `null`) means success → resolves with the result.
- Success callback with no result (`cb(null)`) → resolves with `undefined`.
- Only the **first** result after `err` is used; extra callback args (`cb(null, a, b)`) are ignored.
- A deferred callback (fires on a later tick) still settles the promise; each call returns a
  **fresh, independent** promise.
- `this` binding preserved when the twin is called as a method.
- `promisifyAll` leaves non-function properties untouched, adds no `<name>Async` for them, and
  works on a **frozen** source without mutating it.
- `promisify` on a non-function / `promisifyAll` on a non-object → `TypeError`.

## Constraints

- No external libraries. Plain modern JS (ESM). Do not use `util.promisify`.
- Only the **first** result value after `err` is used (Node's default convention).

## Example

```js
import { readFile } from 'node:fs'
const readFileAsync = promisify(readFile)
const text = await readFileAsync('./config.json', 'utf8') // resolves with the contents

const db = { get: (key, cb) => cb(null, cache[key]) }
const asyncDb = promisifyAll(db)
await asyncDb.getAsync('user:1') // promisified twin
```

## What a strong answer looks like

- Wrapper is a `function`, not an arrow, so `this` forwards correctly to `fn`.
- Appends the callback as the **last** argument via `fn.call(this, ...args, cb)`.
- `promisifyAll` returns a fresh object and never mutates the input; only function
  properties get twins.
- Validates inputs at the boundary (`TypeError`) instead of failing deep inside a promise.
- Understands the single-result limitation and can name `promisify.custom` as the escape hatch.

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/01-promisify` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/01-promisify` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
