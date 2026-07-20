// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Factorial of a non-negative integer. factorial(0) === 1.
 * A negative OR non-integer n throws a RangeError.
 *
 * @param {number} n
 * @returns {number}
 */
export function factorial(n) {
  throw new Error('Not implemented')
}

/**
 * The n-th Fibonacci number (fib(0) === 0, fib(1) === 1). Must run in linear time
 * (memoize or iterate — no exponential double recursion). A negative OR non-integer n
 * throws a RangeError.
 *
 * @param {number} n
 * @returns {number}
 */
export function fib(n) {
  throw new Error('Not implemented')
}

/**
 * Sum of every FINITE number found in an arbitrarily nested array. Recurses into arrays
 * only; NaN, ±Infinity, strings, and all non-numbers are ignored (no coercion). Pure.
 *
 * @param {unknown[]} nested
 * @returns {number}
 */
export function deepSum(nested) {
  throw new Error('Not implemented')
}

/**
 * Flat array of every node in pre-order (node, then each child's subtree, left to right).
 * Children live under node[childrenKey]; missing/empty means leaf. Do not mutate the tree.
 *
 * @param {Record<string, any>} node
 * @param {string} [childrenKey]
 * @returns {Record<string, any>[]}
 */
export function flattenTree(node, childrenKey = 'children') {
  throw new Error('Not implemented')
}

/**
 * base ** exp for a non-negative integer exp, computed recursively. power(base, 0) === 1.
 * A negative OR non-integer exp throws a RangeError.
 *
 * @param {number} base
 * @param {number} exp
 * @returns {number}
 */
export function power(base, exp) {
  throw new Error('Not implemented')
}
