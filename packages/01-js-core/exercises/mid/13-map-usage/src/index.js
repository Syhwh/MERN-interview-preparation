// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Count word frequencies (case-insensitive) in first-seen order.
 * @param {string} text
 * @returns {Map<string, number>}
 */
export function wordFrequency(text) {
  throw new Error('Not implemented')
}

/**
 * Group array elements by keyFn into a Map, preserving first-seen key order
 * and original element order within each group.
 * @template T, K
 * @param {T[]} arr
 * @param {(element: T) => K} keyFn
 * @returns {Map<K, T[]>}
 */
export function groupByToMap(arr, keyFn) {
  throw new Error('Not implemented')
}

/**
 * Swap keys and values. On duplicate values, the last key wins.
 * @template K, V
 * @param {Map<K, V>} map
 * @returns {Map<V, K>}
 */
export function invertMap(map) {
  throw new Error('Not implemented')
}

/**
 * Merge maps left-to-right; a later map's value wins on key collisions.
 * @template K, V
 * @param {...Map<K, V>} maps
 * @returns {Map<K, V>}
 */
export function mergeMaps(...maps) {
  throw new Error('Not implemented')
}
