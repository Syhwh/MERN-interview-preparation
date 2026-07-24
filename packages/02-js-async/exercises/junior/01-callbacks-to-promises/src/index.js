// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Resolve after `ms` milliseconds.
 *
 * @param {number} ms
 * @returns {Promise<void>}
 */
export function wait(ms) {
  // TODO: return `new Promise(...)`. In the executor, call setTimeout and hand
  // it `resolve` so the promise fulfills once `ms` has elapsed.
  void ms
  throw new Error('Not implemented')
}

/**
 * Wrap a node-style `fn(cb)` — where `cb` is `(err, result) => ...` — into a
 * function that returns a Promise.
 *
 * @template T
 * @param {(cb: (err: unknown, result: T) => void) => void} fn
 * @returns {() => Promise<T>}
 */
export function promisify(fn) {
  // Plumbing already written — a non-function has no callback to bridge.
  if (typeof fn !== 'function') {
    throw new TypeError('promisify expects a function')
  }
  return function promisified() {
    // TODO: return `new Promise((resolve, reject) => ...)`. Call `fn` with a
    // callback `(err, result)`: reject on a truthy `err`, otherwise resolve
    // with `result`.
    throw new Error('Not implemented')
  }
}
