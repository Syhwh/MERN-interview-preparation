// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A counter with encapsulated state.
 *
 * @param {number} [start]
 * @param {number} [step]
 * @returns {{ inc(): number, dec(): number, reset(): number, value(): number }}
 */
export function createCounter(start = 0, step = 1) {
  throw new Error('Not implemented')
}

/**
 * Wrap `fn` so it runs only once; later calls return the cached first result.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn
 * @returns {(...args: Parameters<F>) => ReturnType<F>}
 */
export function once(fn) {
  throw new Error('Not implemented')
}

/**
 * A boolean toggle with encapsulated state.
 *
 * @param {boolean} [initial]
 * @returns {{ toggle(): boolean, value(): boolean, set(v: unknown): boolean }}
 */
export function createToggle(initial = false) {
  throw new Error('Not implemented')
}
