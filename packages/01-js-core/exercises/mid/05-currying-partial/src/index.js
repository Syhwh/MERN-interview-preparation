// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Returns a curried version of `fn`. Arity is taken from `fn.length`. Arguments are
 * collected across calls until at least `arity` are gathered, then `fn` is invoked.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to curry.
 * @returns {(...args: any[]) => any}
 */
export function curry(fn) {
  throw new Error('Not implemented')
}

/**
 * Returns a function that calls `fn` with `preset` args bound to the front, followed by
 * the later-supplied arguments.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to partially apply.
 * @param {...any} preset - Arguments bound to the front.
 * @returns {(...args: any[]) => ReturnType<F>}
 */
export function partial(fn, ...preset) {
  throw new Error('Not implemented')
}

/**
 * Returns a function that calls `fn` with the later-supplied arguments first, followed
 * by the `preset` args at the end.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to partially apply.
 * @param {...any} preset - Arguments bound to the end.
 * @returns {(...args: any[]) => ReturnType<F>}
 */
export function partialRight(fn, ...preset) {
  throw new Error('Not implemented')
}
