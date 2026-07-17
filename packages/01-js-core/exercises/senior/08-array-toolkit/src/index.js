// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Flatten nested arrays up to `depth` levels into a new array. Only arrays
 * are flattened — other iterables (Sets, strings) are treated as values.
 * Sparse-array holes are skipped at every level (native flat() semantics),
 * so `depth: 0` returns a dense shallow copy. Never mutates the input.
 *
 * @param {unknown[]} arr - The array to flatten. Not mutated.
 * @param {number} [depth=1] - Levels to flatten; `Infinity` flattens fully.
 * @returns {unknown[]} A new, flattened array.
 * @throws {TypeError} If `arr` is not an array.
 */
export function flattenDepth(arr, depth = 1) {
  throw new Error('Not implemented')
}

/**
 * Group items by the key `keyFn` derives for each. Keys compare by
 * SameValueZero (NaN groups together; objects by reference identity).
 * The Map iterates in first-seen key order. Sparse-array holes are skipped.
 *
 * @template T, K
 * @param {Iterable<T>} items - Source items. Not mutated.
 * @param {(item: T) => K} keyFn - Derives the group key for an item.
 * @returns {Map<K, T[]>} Key → items in encounter order.
 */
export function groupBy(items, keyFn) {
  throw new Error('Not implemented')
}

/**
 * Keep the FIRST occurrence per key, comparing keys by SameValueZero, in
 * O(n): `keyFn` runs exactly once per item and lookups are O(1).
 * Sparse-array holes are skipped. Never mutates the input.
 *
 * @template T
 * @param {Iterable<T>} items - Source items. Not mutated.
 * @param {(item: T) => unknown} keyFn - Derives the identity key for an item.
 * @returns {T[]} New array of first occurrences, in encounter order.
 */
export function uniqueBy(items, keyFn) {
  throw new Error('Not implemented')
}

/**
 * Split any iterable into arrays of `size` elements; the last chunk may be
 * shorter. Validates `size` BEFORE consuming the iterable.
 *
 * @template T
 * @param {Iterable<T>} items - Source; works on arrays, generators, Sets…
 * @param {number} size - Chunk length; must be a positive integer.
 * @returns {T[][]} A new array of chunks.
 * @throws {RangeError} If `size` is not a positive integer.
 */
export function chunk(items, size) {
  throw new Error('Not implemented')
}
