// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Convert a Node-style error-first callback function into a promise-returning one.
 *
 * The returned function appends a `(err, result)` callback as the final argument
 * to `fn`. A truthy `err` rejects; otherwise the promise resolves with `result`.
 * `this` at the call site is forwarded to `fn`.
 *
 * @template T
 * @param {(...args: any[]) => void} fn - Error-first callback function.
 * @returns {(...args: any[]) => Promise<T>}
 */
export function promisify(fn) {
  throw new Error('Not implemented')
}

/**
 * Return a new object exposing a promisified `<name>Async` twin for every own
 * function property of `obj`. Original properties are carried over untouched.
 *
 * @param {object} obj
 * @returns {object}
 */
export function promisifyAll(obj) {
  throw new Error('Not implemented')
}
