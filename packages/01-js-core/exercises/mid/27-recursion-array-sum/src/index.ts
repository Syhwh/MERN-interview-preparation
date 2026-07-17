// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Recursive array-sum drills. See README.md for the full contract.
 * Every function must be recursive — no reduce, no flat(), no whole-array loop.
 */

/** Sum a flat array of numbers as head + sum(rest) (linear recursion). sum([]) === 0. */
export function sum(arr: number[]): number {
  void arr
  throw new Error('Not implemented')
}

/** Sum a flat array tail-recursively with a running accumulator. sumTail([]) === 0. */
export function sumTail(arr: number[], acc: number = 0): number {
  void arr
  void acc
  throw new Error('Not implemented')
}

/**
 * Sum every number at any depth of a nested array (tree recursion). Non-number leaves
 * and NaN are skipped. sumDeep([]) === 0.
 */
export function sumDeep(nested: readonly unknown[]): number {
  void nested
  throw new Error('Not implemented')
}

/**
 * Sum a flat array without overflowing the call stack (e.g. 200000 elements). Stay
 * recursive via a trampoline or chunked recursion. sumSafe([]) === 0.
 */
export function sumSafe(arr: number[]): number {
  void arr
  throw new Error('Not implemented')
}
