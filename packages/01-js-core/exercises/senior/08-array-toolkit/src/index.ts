// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Array toolkit: flattenDepth, groupBy, uniqueBy, chunk.
 *
 * See README.md for the full contract.
 */

/**
 * Flatten nested arrays up to `depth` levels into a new array. Only arrays
 * are flattened — other iterables (Sets, strings) are treated as values.
 *
 * @throws {TypeError} If `arr` is not an array.
 */
export function flattenDepth(arr: unknown[], depth = 1): unknown[] {
  void arr
  void depth
  throw new Error('Not implemented')
}

/**
 * Group items by the key `keyFn` derives for each. Keys compare by
 * SameValueZero. The Map iterates in first-seen key order.
 */
export function groupBy<T, K>(items: Iterable<T>, keyFn: (item: T) => K): Map<K, T[]> {
  void items
  void keyFn
  throw new Error('Not implemented')
}

/**
 * Keep the FIRST occurrence per key, comparing keys by SameValueZero, in O(n).
 */
export function uniqueBy<T>(items: Iterable<T>, keyFn: (item: T) => unknown): T[] {
  void items
  void keyFn
  throw new Error('Not implemented')
}

/**
 * Split any iterable into arrays of `size` elements; the last chunk may be
 * shorter. Validates `size` BEFORE consuming the iterable.
 *
 * @throws {RangeError} If `size` is not a positive integer.
 */
export function chunk<T>(items: Iterable<T>, size: number): T[][] {
  void items
  void size
  throw new Error('Not implemented')
}
