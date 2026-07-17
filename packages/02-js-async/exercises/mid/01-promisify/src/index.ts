// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Convert a Node-style error-first callback function into a promise-returning one.
 *
 * See README.md for the full contract.
 */

/**
 * Convert a Node-style error-first callback function into a promise-returning one.
 * The returned function appends a `(err, result)` callback as the final argument
 * to `fn`; a truthy `err` rejects, otherwise the promise resolves with `result`.
 * `this` at the call site is forwarded to `fn`.
 */
export function promisify<T>(
  fn: (...args: any[]) => void,
): (...args: any[]) => Promise<T> {
  void fn
  throw new Error('Not implemented')
}

/**
 * Return a new object exposing a promisified `<name>Async` twin for every own
 * function property of `obj`. Original properties are carried over untouched.
 */
export function promisifyAll(obj: object): object {
  void obj
  throw new Error('Not implemented')
}
