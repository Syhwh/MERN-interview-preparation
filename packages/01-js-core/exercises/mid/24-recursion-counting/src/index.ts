// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Recursively count things at any depth in an arbitrarily nested structure.
 * A "container" is an array or a plain object; everything else is a leaf.
 * See README.md for the full contract.
 */

/** Count how many leaf values satisfy `predicate`, anywhere in `nested`. */
export function countDeep(
  nested: unknown,
  predicate: (value: unknown) => boolean,
): number {
  void nested
  void predicate
  throw new Error('Not implemented')
}

/** Count how many leaf values equal `target` (SameValueZero), anywhere in `nested`. */
export function countOccurrences(nested: unknown, target: unknown): number {
  void nested
  void target
  throw new Error('Not implemented')
}

/** The maximum nesting depth. A leaf has depth 0; an empty container has depth 1. */
export function maxDepth(nested: unknown): number {
  void nested
  throw new Error('Not implemented')
}
