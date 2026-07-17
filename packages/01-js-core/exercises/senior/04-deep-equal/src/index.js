// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Structural deep equality.
 *
 * SameValueZero for primitives (NaN === NaN, +0 === -0), prototype-identity
 * gate for objects, Date/RegExp/boxed-primitive semantics, sparse-array holes,
 * enumerable string + symbol keys, Map (identity keys, deep values), Set (deep
 * membership), byte-wise TypedArray/ArrayBuffer comparison, and cycle-safe
 * traversal. See README.md for the full contract.
 *
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean} Whether `a` and `b` are deeply equal.
 */
export function deepEqual(a, b) {
  throw new Error('Not implemented')
}
