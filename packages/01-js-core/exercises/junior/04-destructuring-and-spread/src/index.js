// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Swap the two elements of a pair. Returns a NEW `[b, a]`; the input is never mutated.
 *
 * @template A
 * @template B
 * @param {readonly [A, B]} pair
 * @returns {[B, A]}
 */
export function swap(pair) {
  // TODO: destructure the two elements, then return them in a new array in swapped order.
  throw new Error('Not implemented')
}

/**
 * Merge `overrides` on top of `defaults` into a NEW object. On a key collision the value
 * from `overrides` wins. Neither input is mutated.
 *
 * @template {Record<string, unknown>} D
 * @template {Record<string, unknown>} O
 * @param {D} defaults
 * @param {O} overrides
 * @returns {D & O}
 */
export function mergeConfig(defaults, overrides) {
  // TODO: spread both into a fresh object. Whichever is spread LAST wins collisions.
  throw new Error('Not implemented')
}

/**
 * The first element of `arr`, or `undefined` if `arr` is empty. The input is never mutated.
 *
 * @template T
 * @param {readonly T[]} arr
 * @returns {T | undefined}
 */
export function head(arr) {
  // TODO: destructure the first slot.
  throw new Error('Not implemented')
}

/**
 * A NEW array of every element of `arr` except the first. Empty/single-element input → [].
 * The input is never mutated.
 *
 * @template T
 * @param {readonly T[]} arr
 * @returns {T[]}
 */
export function rest(arr) {
  // TODO: use a rest element in the destructuring pattern to collect everything after the
  // first element.
  throw new Error('Not implemented')
}
