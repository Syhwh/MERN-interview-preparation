// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Functional composition helpers. See README.md for the full contract.
 */

/** Compose functions left → right. Empty → identity (returns its single argument). */
export function pipe(...fns: ((arg: any) => any)[]): (...args: any[]) => any {
  void fns
  throw new Error('Not implemented')
}

/** Compose functions right → left. Empty → identity (returns its single argument). */
export function compose(...fns: ((arg: any) => any)[]): (...args: any[]) => any {
  void fns
  throw new Error('Not implemented')
}

/** Single-argument memoizer backed by a Map. `fn` runs at most once per distinct key. */
export function memoizeSimple<A, R>(fn: (arg: A) => R): (arg: A) => R {
  void fn
  throw new Error('Not implemented')
}

/** Returns a predicate that is the boolean negation of `pred`. */
export function negate(
  pred: (...args: any[]) => any,
): (...args: any[]) => boolean {
  void pred
  throw new Error('Not implemented')
}

/** Runs `fn(value)` for its side effect and returns `value` unchanged. */
export function tap<T>(fn: (value: T) => void): (value: T) => T {
  void fn
  throw new Error('Not implemented')
}
