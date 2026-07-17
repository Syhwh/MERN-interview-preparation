// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Array transformation helpers. See README.md for the full contract.
 */

/** Sum of `fn(element)` across `arr`. Empty array → 0. */
export function sumBy<T>(arr: T[], fn: (element: T) => number): number {
  void arr
  void fn
  throw new Error('Not implemented')
}

/** The element whose `fn(element)` is largest. Ties → first. Empty array → undefined. */
export function maxBy<T>(arr: T[], fn: (element: T) => number): T | undefined {
  void arr
  void fn
  throw new Error('Not implemented')
}

/** Maps each `String(fn(element))` to the number of elements that produced it. */
export function countBy<T>(
  arr: T[],
  fn: (element: T) => unknown,
): Record<string, number> {
  void arr
  void fn
  throw new Error('Not implemented')
}

/** A new array of `element[key]` for each element. */
export function pluck<T>(arr: T[], key: keyof T | string): unknown[] {
  void arr
  void key
  throw new Error('Not implemented')
}

/** A new, stably sorted array ordered by `element[key]`. Never mutates `arr`. */
export function sortByKey<T>(
  arr: T[],
  key: keyof T | string,
  dir: 'asc' | 'desc' = 'asc',
): T[] {
  void arr
  void key
  void dir
  throw new Error('Not implemented')
}
