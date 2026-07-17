// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Recursively count things at any depth in an arbitrarily nested structure.
 * A "container" is an array or a plain object; everything else is a leaf.
 * See README.md for the full contract.
 */

/**
 * Count how many leaf values satisfy `predicate`, anywhere in `nested`.
 * Recurses into arrays and plain objects; applies `predicate` only to leaves.
 *
 * @param {unknown} nested - The structure to walk.
 * @param {(value: unknown) => boolean} predicate - Tested against each leaf value.
 * @returns {number}
 */
export function countDeep(nested, predicate) {
  void nested
  void predicate
  throw new Error('Not implemented')
}

/**
 * Count how many leaf values equal `target` (SameValueZero), anywhere in `nested`.
 *
 * @param {unknown} nested - The structure to walk.
 * @param {unknown} target - The value to match (NaN matches NaN, +0 matches -0).
 * @returns {number}
 */
export function countOccurrences(nested, target) {
  void nested
  void target
  throw new Error('Not implemented')
}

/**
 * The maximum nesting depth. A leaf has depth 0; an empty container has depth 1.
 *
 * @param {unknown} nested - The structure to measure.
 * @returns {number}
 */
export function maxDepth(nested) {
  void nested
  throw new Error('Not implemented')
}
