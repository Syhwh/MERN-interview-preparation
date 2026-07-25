/**
 * A new array with every number doubled. `nums` is never mutated.
 *
 * `map` visits each element, applies the callback, and collects the results into a fresh
 * array — the shape-preserving "transform each element" tool.
 */
export function doubled(nums) {
  return nums.map((n) => n * 2)
}

/**
 * A new array of just the even numbers, in their original order. `nums` is never mutated.
 *
 * `filter` keeps only the elements for which the predicate is true, in place order.
 */
export function evens(nums) {
  return nums.filter((n) => n % 2 === 0)
}

/**
 * The sum of all the numbers. Empty array → 0. `nums` is never mutated.
 *
 * `reduce` folds the list into a single value, threading a running total from an initial 0.
 */
export function sumOf(nums) {
  return nums.reduce((total, n) => total + n, 0)
}

/**
 * The first element for which `predicate(element)` is true, or `undefined` if none match.
 * Returns the element itself (the same reference), not a copy. `arr` is never mutated.
 *
 * `find` short-circuits at the first match and returns that element.
 */
export function firstMatching(arr, predicate) {
  return arr.find(predicate)
}
