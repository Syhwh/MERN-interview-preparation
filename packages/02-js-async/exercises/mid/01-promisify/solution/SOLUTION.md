# Solution notes — promisify / promisifyAll

## Approach

`promisify` returns a `function` (not an arrow) so `this` at the call site flows
through to the wrapped callback function via `fn.call(this, ...args, cb)`. The
appended callback implements the error-first contract: truthy `err` rejects,
otherwise resolve with the single `result`.

`promisifyAll` builds a **new** object (same prototype) and, for each own function
property, copies the original and attaches a `<name>Async` twin. It never mutates
the source and never adds twins for non-function properties.

## Key decisions & tradeoffs

- **`function` over arrow** — arrows capture the enclosing `this`; the whole point
  of the wrapper is to forward the caller's `this`, so an arrow would silently break
  `this`-dependent methods.
- **Single result only** — Node's error-first convention passes one value after the
  error. Multi-value callbacks (`cb(null, a, b)`) are out of scope; `util.promisify`
  handles them via a symbol, which is a senior-level extension.
- **New object, prototype preserved** — `Object.create(getPrototypeOf(obj))` keeps
  inherited behavior while guaranteeing the source stays untouched.
- **Validation at the boundary** — non-function input to `promisify` and non-object
  input to `promisifyAll` throw `TypeError` synchronously, before any promise exists.

## Complexity

- `promisify`: O(1) wrapper creation; each call is O(#args).
- `promisifyAll`: O(n) over own keys.

## What interviewers probe next

- *"Why not an arrow function for the wrapper?"* — It would capture lexical `this`
  and break method calls like `obj.readAsync()`.
- *"What about callbacks that yield multiple results?"* — Node signals this with
  `promisify.custom`/`argumentNames`; by default only the first result is used.
- *"Does the returned promise leak if the callback is never called?"* — Yes, it stays
  pending forever. Real wrappers pair this with a timeout (see fetch-with-timeout).
