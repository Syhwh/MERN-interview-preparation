// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Turn callbacks and timers into promises. See README.md for the full contract.
 */

/**
 * Resolve after `ms` milliseconds.
 */
export function wait(ms: number): Promise<void> {
  // TODO: return `new Promise(...)`. In the executor, call setTimeout and hand
  // it `resolve` so the promise fulfills once `ms` has elapsed.
  void ms
  throw new Error('Not implemented')
}

/**
 * Wrap a node-style `fn(cb)` — where `cb` is `(err, result) => ...` — into a
 * function that returns a Promise.
 */
export function promisify<T>(
  fn: (cb: (err: unknown, result: T) => void) => void,
): () => Promise<T> {
  // Plumbing already written — a non-function has no callback to bridge.
  if (typeof fn !== 'function') {
    throw new TypeError('promisify expects a function')
  }
  return function promisified(): Promise<T> {
    // TODO: return `new Promise((resolve, reject) => ...)`. Call `fn` with a
    // callback `(err, result)`: reject on a truthy `err`, otherwise resolve
    // with `result`.
    throw new Error('Not implemented')
  }
}
