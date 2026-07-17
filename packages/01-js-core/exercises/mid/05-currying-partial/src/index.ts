// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Currying and partial application. See README.md for the full contract.
 */

/**
 * Returns a curried version of `fn`. Arity is taken from `fn.length`. Arguments are
 * collected across calls until at least `arity` are gathered, then `fn` is invoked.
 */
export function curry<F extends (...args: any[]) => any>(
  fn: F,
): (...args: any[]) => any {
  void fn
  throw new Error('Not implemented')
}

/**
 * Returns a function that calls `fn` with `preset` args bound to the front, followed by
 * the later-supplied arguments.
 */
export function partial<F extends (...args: any[]) => any>(
  fn: F,
  ...preset: any[]
): (...args: any[]) => ReturnType<F> {
  void fn
  void preset
  throw new Error('Not implemented')
}

/**
 * Returns a function that calls `fn` with the later-supplied arguments first, followed
 * by the `preset` args at the end.
 */
export function partialRight<F extends (...args: any[]) => any>(
  fn: F,
  ...preset: any[]
): (...args: any[]) => ReturnType<F> {
  void fn
  void preset
  throw new Error('Not implemented')
}
