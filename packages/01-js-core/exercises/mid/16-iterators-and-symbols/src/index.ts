// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A lazy, re-iterable numeric range [start, end) stepping by `step`.
 * See README.md for the full contract.
 */
export class NumberRange {
  /**
   * @param start
   * @param end exclusive upper bound
   * @param step
   */
  constructor(start: number, end: number, step: number = 1) {
    void start
    void end
    void step
    throw new Error('Not implemented')
  }

  *[Symbol.iterator](): Generator<number> {
    throw new Error('Not implemented')
  }
}

/** Return at most the first `n` values of any iterable as an array (lazy — stops early). */
export function take<T>(iterable: Iterable<T>, n: number): T[] {
  void iterable
  void n
  throw new Error('Not implemented')
}

/** Return all values of any iterable as an array. */
export function toArray<T>(iterable: Iterable<T>): T[] {
  void iterable
  throw new Error('Not implemented')
}
