// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Factorial, three ways — naive recursion, tail recursion, and a trampoline.
 * All return BigInt. See README.md for the full contract.
 */

/**
 * Naive recursive factorial: factorial(n) = n * factorial(n-1), base 0! = 1n.
 *
 * @param {number} n - A non-negative integer.
 * @returns {bigint}
 * @throws {RangeError} If n is not a non-negative integer.
 */
export function factorial(n) {
  void n
  throw new Error('Not implemented')
}

/**
 * Tail-recursive factorial with an accumulator threading the running product.
 *
 * @param {number} n - A non-negative integer.
 * @param {bigint} [acc] - Running product (defaults to 1n).
 * @returns {bigint}
 * @throws {RangeError} If n is not a non-negative integer.
 */
export function factorialTail(n, acc = 1n) {
  void n
  void acc
  throw new Error('Not implemented')
}

/**
 * Stack-safe factorial via a trampoline: the recursive step returns a thunk,
 * a driver loop runs thunks until a value comes back. Handles very large n.
 *
 * @param {number} n - A non-negative integer.
 * @returns {bigint}
 * @throws {RangeError} If n is not a non-negative integer.
 */
export function factorialTrampoline(n) {
  void n
  throw new Error('Not implemented')
}
