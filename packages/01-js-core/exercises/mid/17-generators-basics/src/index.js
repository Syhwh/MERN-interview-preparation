// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Yield start, start+step, ... up to (not including) end. Negative step counts down.
 * @param {number} start
 * @param {number} end
 * @param {number} [step]
 * @returns {Generator<number>}
 */
export function* range(start, end, step = 1) {
  throw new Error('Not implemented')
}

/**
 * Yield arrays pairing the i-th element of each iterable; stop at the shortest.
 * @param {...Iterable<unknown>} iterables
 * @returns {Generator<unknown[]>}
 */
export function* zip(...iterables) {
  throw new Error('Not implemented')
}

/**
 * Yield [index, value] pairs, indices counting up from `start`.
 * @template T
 * @param {Iterable<T>} iterable
 * @param {number} [start]
 * @returns {Generator<[number, T]>}
 */
export function* enumerate(iterable, start = 0) {
  throw new Error('Not implemented')
}

/**
 * Yield consecutive arrays of length `size` (last may be shorter). size must be >= 1.
 * @template T
 * @param {Iterable<T>} iterable
 * @param {number} size
 * @returns {Generator<T[]>}
 */
export function* chunk(iterable, size) {
  throw new Error('Not implemented')
}
