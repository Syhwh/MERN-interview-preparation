// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Factorial, three ways — naive recursion, tail recursion, and a trampoline.
 * All return BigInt. See README.md for the full contract.
 */

/** Naive recursive factorial: factorial(n) = n * factorial(n-1), base 0! = 1n. */
export function factorial(n: number): bigint {
  void n
  throw new Error('Not implemented')
}

/** Tail-recursive factorial with an accumulator threading the running product. */
export function factorialTail(n: number, acc: bigint = 1n): bigint {
  void n
  void acc
  throw new Error('Not implemented')
}

/** Stack-safe factorial via a trampoline (thunks driven by a loop). */
export function factorialTrampoline(n: number): bigint {
  void n
  throw new Error('Not implemented')
}
