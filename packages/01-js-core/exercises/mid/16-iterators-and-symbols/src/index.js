// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A lazy, re-iterable numeric range [start, end) stepping by `step`.
 * See README.md for the full contract.
 */
export class NumberRange {
  /**
   * @param {number} start
   * @param {number} end - exclusive upper bound
   * @param {number} [step]
   */
  constructor(start, end, step = 1) {
    throw new Error('Not implemented')
  }

  *[Symbol.iterator]() {
    throw new Error('Not implemented')
  }
}

/**
 * Return at most the first `n` values of any iterable as an array (lazy — stops early).
 * @template T
 * @param {Iterable<T>} iterable
 * @param {number} n
 * @returns {T[]}
 */
export function take(iterable, n) {
  throw new Error('Not implemented')
}

/**
 * Return all values of any iterable as an array.
 * @template T
 * @param {Iterable<T>} iterable
 * @returns {T[]}
 */
export function toArray(iterable) {
  throw new Error('Not implemented')
}
