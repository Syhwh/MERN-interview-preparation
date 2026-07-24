// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A copy of `obj` with `key` set to `value`. The input `obj` must NOT be mutated.
 *
 * @template {Record<string, unknown>} T
 * @param {T} obj
 * @param {string} key
 * @param {unknown} value
 * @returns {Record<string, unknown>}
 */
export function withUpdatedField(obj, key, value) {
  // TODO: build and return a NEW object that copies obj's fields, then set `key` to
  // `value`. Do not assign onto `obj` itself.
  throw new Error('Not implemented')
}

/**
 * A new array equal to `arr` with `item` added at the end. `arr` must NOT be mutated.
 *
 * @template T
 * @param {readonly T[]} arr
 * @param {T} item
 * @returns {T[]}
 */
export function appended(arr, item) {
  // TODO: return a NEW array with `item` on the end. `arr.push(...)` would mutate — avoid it.
  throw new Error('Not implemented')
}

/**
 * A new array equal to `arr` with the element at `index` removed. `arr` must NOT be
 * mutated. An out-of-range index yields an unchanged copy.
 *
 * @template T
 * @param {readonly T[]} arr
 * @param {number} index
 * @returns {T[]}
 */
export function removedAt(arr, index) {
  // TODO: return a NEW array containing every element except the one at `index`.
  // `arr.splice(...)` would mutate — avoid it.
  throw new Error('Not implemented')
}
