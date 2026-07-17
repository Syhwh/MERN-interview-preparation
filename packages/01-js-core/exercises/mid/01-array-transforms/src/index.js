// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Sum of `fn(element)` across `arr`. Empty array → 0.
 *
 * @template T
 * @param {T[]} arr
 * @param {(element: T) => number} fn
 * @returns {number}
 */
export function sumBy(arr, fn) {
  throw new Error('Not implemented')
}

/**
 * The element whose `fn(element)` is largest. Ties → first. Empty array → undefined.
 *
 * @template T
 * @param {T[]} arr
 * @param {(element: T) => number} fn
 * @returns {T | undefined}
 */
export function maxBy(arr, fn) {
  throw new Error('Not implemented')
}

/**
 * Maps each `String(fn(element))` to the number of elements that produced it.
 *
 * @template T
 * @param {T[]} arr
 * @param {(element: T) => unknown} fn
 * @returns {Record<string, number>}
 */
export function countBy(arr, fn) {
  throw new Error('Not implemented')
}

/**
 * A new array of `element[key]` for each element.
 *
 * @template T
 * @param {T[]} arr
 * @param {keyof T | string} key
 * @returns {unknown[]}
 */
export function pluck(arr, key) {
  throw new Error('Not implemented')
}

/**
 * A new, stably sorted array ordered by `element[key]`. Never mutates `arr`.
 *
 * @template T
 * @param {T[]} arr
 * @param {keyof T | string} key
 * @param {'asc' | 'desc'} [dir]
 * @returns {T[]}
 */
export function sortByKey(arr, key, dir = 'asc') {
  throw new Error('Not implemented')
}
