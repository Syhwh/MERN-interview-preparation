// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Recursive array-sum drills. See README.md for the full contract.
 * Every function must be recursive — no reduce, no flat(), no whole-array loop.
 */

/**
 * Sum a flat array of numbers as head + sum(rest) (linear, non-tail recursion).
 * sum([]) === 0.
 *
 * @param {number[]} arr
 * @returns {number}
 */
export function sum(arr) {
  throw new Error('Not implemented')
}

/**
 * Sum a flat array of numbers, tail-recursively, threading a running accumulator.
 * sumTail([]) === 0.
 *
 * @param {number[]} arr
 * @param {number} [acc=0]
 * @returns {number}
 */
export function sumTail(arr, acc = 0) {
  throw new Error('Not implemented')
}

/**
 * Sum every number found at any depth of an arbitrarily nested array (tree recursion).
 * Non-number leaves (strings, booleans, null, undefined, objects) are skipped, and NaN
 * is skipped. sumDeep([]) === 0.
 *
 * @param {readonly unknown[]} nested
 * @returns {number}
 */
export function sumDeep(nested) {
  throw new Error('Not implemented')
}

/**
 * Sum a flat array of numbers without overflowing the call stack, even for very large
 * inputs (e.g. 200000 elements). Stay recursive: use a trampoline or chunked recursion.
 * sumSafe([]) === 0.
 *
 * @param {number[]} arr
 * @returns {number}
 */
export function sumSafe(arr) {
  throw new Error('Not implemented')
}
