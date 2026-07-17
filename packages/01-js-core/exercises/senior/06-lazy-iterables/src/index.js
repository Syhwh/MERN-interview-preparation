// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A lazy, chainable view over any iterable. Stages (`map`, `filter`, `take`,
 * `drop`, `flatMap`) execute nothing until a consumer (`toArray`, `reduce`,
 * `first`, `for...of`, spread) pulls elements through the chain.
 *
 * @template T
 * @typedef {Iterable<T> & {
 *   map: (fn: (value: T) => any) => Sequence<any>,
 *   filter: (fn: (value: T) => boolean) => Sequence<T>,
 *   take: (n: number) => Sequence<T>,
 *   drop: (n: number) => Sequence<T>,
 *   flatMap: (fn: (value: T) => any) => Sequence<any>,
 *   toArray: () => T[],
 *   reduce: (fn: (acc: any, value: T) => any, init?: any) => any,
 *   first: () => T | undefined,
 * }} Sequence
 */

/**
 * Numbers from `start` (inclusive) to `end` (exclusive), stepping by `step`.
 * Infinite when `end` is omitted (in the direction of `step`). Re-iterable.
 *
 * @param {number} start - First value yielded.
 * @param {number} [end] - Exclusive upper (or lower, for negative steps) bound.
 * @param {number} [step=1] - Increment per element.
 * @returns {Iterable<number>}
 * @throws {RangeError} Eagerly, if `step` is zero or not finite.
 */
export function range(start, end, step = 1) {
  throw new Error('Not implemented')
}

/**
 * Wrap any iterable in a lazy, chainable sequence. See README.md for the
 * full contract (laziness, re-iterability, early-termination cleanup).
 *
 * @template T
 * @param {Iterable<T>} iterable - The source; consumed lazily, never buffered.
 * @returns {Sequence<T>}
 */
export function seq(iterable) {
  throw new Error('Not implemented')
}
