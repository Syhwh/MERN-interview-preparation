// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Compose functions left → right. Empty → identity (returns its single argument).
 *
 * @param {...(arg: any) => any} fns
 * @returns {(...args: any[]) => any}
 */
export function pipe(...fns) {
  throw new Error('Not implemented')
}

/**
 * Compose functions right → left. Empty → identity (returns its single argument).
 *
 * @param {...(arg: any) => any} fns
 * @returns {(...args: any[]) => any}
 */
export function compose(...fns) {
  throw new Error('Not implemented')
}

/**
 * Single-argument memoizer backed by a Map. `fn` runs at most once per distinct key.
 *
 * @template A, R
 * @param {(arg: A) => R} fn
 * @returns {(arg: A) => R}
 */
export function memoizeSimple(fn) {
  throw new Error('Not implemented')
}

/**
 * Returns a predicate that is the boolean negation of `pred`.
 *
 * @param {(...args: any[]) => any} pred
 * @returns {(...args: any[]) => boolean}
 */
export function negate(pred) {
  throw new Error('Not implemented')
}

/**
 * Runs `fn(value)` for its side effect and returns `value` unchanged.
 *
 * @template T
 * @param {(value: T) => void} fn
 * @returns {(value: T) => T}
 */
export function tap(fn) {
  throw new Error('Not implemented')
}
