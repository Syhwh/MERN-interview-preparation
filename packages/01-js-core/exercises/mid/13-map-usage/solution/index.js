/**
 * Count word frequencies (case-insensitive) in first-seen order.
 * @param {string} text
 * @returns {Map<string, number>}
 */
export function wordFrequency(text) {
  const counts = new Map()
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? []
  for (const word of words) {
    // set() on an existing key updates in place without changing its position.
    counts.set(word, (counts.get(word) ?? 0) + 1)
  }
  return counts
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
  const groups = new Map()
  for (const element of arr) {
    const key = keyFn(element)
    const bucket = groups.get(key)
    if (bucket === undefined) {
      groups.set(key, [element])
    } else {
      bucket.push(element)
    }
  }
  return groups
}

/**
 * Swap keys and values. On duplicate values, the last key wins.
 * @template K, V
 * @param {Map<K, V>} map
 * @returns {Map<V, K>}
 */
export function invertMap(map) {
  const inverted = new Map()
  for (const [key, value] of map) {
    // Later entries overwrite earlier ones → last key wins for a repeated value.
    inverted.set(value, key)
  }
  return inverted
}

/**
 * Merge maps left-to-right; a later map's value wins on key collisions.
 * @template K, V
 * @param {...Map<K, V>} maps
 * @returns {Map<K, V>}
 */
export function mergeMaps(...maps) {
  const merged = new Map()
  for (const map of maps) {
    for (const [key, value] of map) {
      merged.set(key, value)
    }
  }
  return merged
}
