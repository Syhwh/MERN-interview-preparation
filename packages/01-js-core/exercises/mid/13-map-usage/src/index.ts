// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Map usage helpers. See README.md for the full contract.
 */

/** Count word frequencies (case-insensitive) in first-seen order. */
export function wordFrequency(text: string): Map<string, number> {
  void text
  throw new Error('Not implemented')
}

/**
 * Group array elements by keyFn into a Map, preserving first-seen key order
 * and original element order within each group.
 */
export function groupByToMap<T, K>(
  arr: T[],
  keyFn: (element: T) => K,
): Map<K, T[]> {
  void arr
  void keyFn
  throw new Error('Not implemented')
}

/** Swap keys and values. On duplicate values, the last key wins. */
export function invertMap<K, V>(map: Map<K, V>): Map<V, K> {
  void map
  throw new Error('Not implemented')
}

/** Merge maps left-to-right; a later map's value wins on key collisions. */
export function mergeMaps<K, V>(...maps: Map<K, V>[]): Map<K, V> {
  void maps
  throw new Error('Not implemented')
}
