# Solution notes — wait / promisify

## Approach

- **`wait`** — `new Promise((resolve) => setTimeout(resolve, ms))`. The executor runs
  synchronously and schedules the timer; when it fires, `resolve` is called with no
  argument, so the promise fulfills with `undefined`. There is no reject path.
- **`promisify`** — validate that `fn` is a function, then return a wrapper. The wrapper
  builds `new Promise((resolve, reject) => fn((err, result) => ...))`. The error-first
  callback rejects on a truthy `err` and resolves with `result` otherwise.

## Key decisions & tradeoffs

- **`resolve` and `reject` are one-shot.** A promise settles exactly once; a second call
  is silently ignored. Checking `err` first and branching keeps the intent obvious.
- **The wrapper defers the work.** `fn` is not invoked inside `promisify`; it is invoked
  when the returned function is called. That is what makes `promisify(fn)` reusable — each
  call starts a fresh promise.
- **Truthy, not `!= null`.** Node's convention is that any truthy `err` means failure.

## Complexity

- Both are O(1) to set up; `wait` holds one timer, `promisify`'s wrapper holds one
  pending promise per call.

## What interviewers probe next

- *"How would you pass arguments through, like `readFile(path, cb)`?"* — Capture `...args`
  in the wrapper and call `fn(...args, callback)`. That is the mid `promisify`.
- *"What about `this`?"* — Use a non-arrow wrapper and call `fn.apply(this, ...)` so a
  method keeps its receiver.
- *"Why factories / deferred calls at all?"* — A bare promise has already started; a
  function that returns a promise lets the caller decide *when* it starts.
