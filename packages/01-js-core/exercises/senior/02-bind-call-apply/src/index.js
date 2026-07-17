// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Invoke `fn` with `this` set to `thisArg` and the given arguments — without
 * using the native `call`/`apply`/`bind` on `fn`.
 *
 * `thisArg` of null/undefined → `globalThis`; primitives are boxed.
 * See README.md for the full contract.
 *
 * @param {Function} fn - The function to invoke.
 * @param {unknown} thisArg - The `this` value for the invocation.
 * @param {...unknown} args - Arguments to pass to `fn`.
 * @returns {unknown} Whatever `fn` returns.
 * @throws {TypeError} If `fn` is not a function.
 */
export function myCall(fn, thisArg, ...args) {
  throw new Error('Not implemented')
}

/**
 * Like `myCall`, but arguments come as a single array (or array-like).
 * `argsArray` of null/undefined means "no arguments".
 *
 * @param {Function} fn - The function to invoke.
 * @param {unknown} thisArg - The `this` value for the invocation.
 * @param {ArrayLike<unknown> | null} [argsArray] - Arguments for `fn`.
 * @returns {unknown} Whatever `fn` returns.
 * @throws {TypeError} If `fn` is not a function.
 */
export function myApply(fn, thisArg, argsArray) {
  throw new Error('Not implemented')
}

/**
 * Return a bound version of `fn`: calling it invokes `fn` with the bound
 * `thisArg` and `[...partial, ...later]`. Constructing it with `new` ignores
 * the bound `thisArg` and creates an instance of the original `fn`
 * (`instanceof` works against `fn.prototype`).
 *
 * @param {Function} fn - The function to bind.
 * @param {unknown} thisArg - The bound `this` value (ignored under `new`).
 * @param {...unknown} partial - Arguments prepended to every invocation.
 * @returns {Function} The bound function.
 * @throws {TypeError} If `fn` is not a function.
 */
export function myBind(fn, thisArg, ...partial) {
  throw new Error('Not implemented')
}
