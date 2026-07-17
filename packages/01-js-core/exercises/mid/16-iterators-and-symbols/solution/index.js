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
    if (step === 0) {
      throw new RangeError('step must not be zero')
    }
    this.start = start
    this.end = end
    this.step = step
  }

  // Generator method: a fresh iterator per call, so the range is re-iterable.
  // Values are computed on demand — nothing is materialized in advance.
  *[Symbol.iterator]() {
    const { start, end, step } = this
    if (step > 0) {
      for (let n = start; n < end; n += step) yield n
    } else {
      for (let n = start; n > end; n += step) yield n
    }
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
  const result = []
  if (n <= 0) return result
  for (const value of iterable) {
    result.push(value)
    // Break stops consuming the source — safe on effectively-infinite iterables.
    if (result.length >= n) break
  }
  return result
}

/**
 * Return all values of any iterable as an array.
 * @template T
 * @param {Iterable<T>} iterable
 * @returns {T[]}
 */
export function toArray(iterable) {
  return [...iterable]
}
