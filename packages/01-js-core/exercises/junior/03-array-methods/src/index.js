// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A new array with every number doubled. `nums` is never mutated.
 * Solve with an array method — no `for`/`while` loop.
 *
 * @param {readonly number[]} nums
 * @returns {number[]}
 */
export function doubled(nums) {
  // TODO: transform each element with `map`.
  throw new Error('Not implemented')
}

/**
 * A new array of just the even numbers, in their original order. `nums` is never mutated.
 * Solve with an array method — no `for`/`while` loop.
 *
 * @param {readonly number[]} nums
 * @returns {number[]}
 */
export function evens(nums) {
  // TODO: keep the even elements with `filter` (a number is even when `n % 2 === 0`).
  throw new Error('Not implemented')
}

/**
 * The sum of all the numbers. Empty array → 0. `nums` is never mutated.
 * Solve with an array method — no `for`/`while` loop.
 *
 * @param {readonly number[]} nums
 * @returns {number}
 */
export function sumOf(nums) {
  // TODO: fold the list into one value with `reduce`, seeded with 0.
  throw new Error('Not implemented')
}

/**
 * The first element for which `predicate(element)` is true, or `undefined` if none match.
 * Returns the element itself, not a copy. `arr` is never mutated.
 * Solve with an array method — no `for`/`while` loop.
 *
 * @template T
 * @param {readonly T[]} arr
 * @param {(item: T) => boolean} predicate
 * @returns {T | undefined}
 */
export function firstMatching(arr, predicate) {
  // TODO: return the first match with `find`.
  throw new Error('Not implemented')
}
