// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Recursion basics. See README.md for the full contract.
 */

/** Factorial of a non-negative integer. factorial(0) === 1. Negative n → RangeError. */
export function factorial(n: number): number {
  void n
  throw new Error('Not implemented')
}

/**
 * The n-th Fibonacci number (fib(0) === 0, fib(1) === 1). Must handle n up to ~50 fast.
 * Negative n → RangeError.
 */
export function fib(n: number): number {
  void n
  throw new Error('Not implemented')
}

/** Sum of every number found in an arbitrarily nested array. Non-numbers and NaN ignored. */
export function deepSum(nested: unknown[]): number {
  void nested
  throw new Error('Not implemented')
}

/** Flat array of every node in pre-order (node, then each child's subtree). */
export function flattenTree(
  node: Record<string, any>,
  childrenKey: string = 'children',
): Record<string, any>[] {
  void node
  void childrenKey
  throw new Error('Not implemented')
}

/** base ** exp for a non-negative integer exp, computed recursively. power(base, 0) === 1. */
export function power(base: number, exp: number): number {
  void base
  void exp
  throw new Error('Not implemented')
}
