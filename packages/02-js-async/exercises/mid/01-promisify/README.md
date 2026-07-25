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

## Run

- `pnpm vitest run packages/02-js-async/exercises/mid/01-promisify` — your implementation
- Interviewers: `TEST_TARGET=solution pnpm vitest run packages/02-js-async/exercises/mid/01-promisify` verifies the reference.

## Solve in JavaScript or TypeScript

This exercise ships two stubs — solve in **either**:

- **JavaScript** → implement `src/index.js`
- **TypeScript** → implement `src/index.ts` (types are strictly checked: `pnpm --filter @interview/02-js-async typecheck`)

Delete the `// @unsolved` line from the file you pick and leave it in the other; the
test suite runs whichever file you unmarked. See CONVENTIONS.md for details.
