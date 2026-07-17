// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A minimal reactive core: `signal`, `computed`, and `effect` with AUTOMATIC
 * dependency tracking. See README.md for the full contract.
 */

/**
 * @template T
 * @typedef {object} Signal
 * @property {() => T} get - Read the current value (subscribes the active observer).
 * @property {(next: T | ((prev: T) => T)) => void} set - Write a value, or an updater fn.
 */

/**
 * @template T
 * @typedef {object} ReadonlySignal
 * @property {() => T} get - Read the derived value (subscribes the active observer).
 */

/**
 * Create a writable reactive value.
 *
 * `set` accepts either a next value or an updater function `(prev) => next`.
 * (If you need to STORE a function value, wrap it: `set(() => myFn)`.)
 * Writing a value `Object.is`-equal to the current one does NOT notify.
 *
 * @template T
 * @param {T} initial
 * @returns {Signal<T>}
 */
export function signal(initial) {
  void initial
  throw new Error('Not implemented')
}

/**
 * Create a read-only derived value. `fn` is re-run when any signal/computed it
 * READ during its last run changes; `.get()` reflects the latest derived value.
 *
 * @template T
 * @param {() => T} fn
 * @returns {ReadonlySignal<T>}
 */
export function computed(fn) {
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `fn` immediately, then re-run it whenever any signal/computed it READ
 * during its last run changes.
 *
 * @param {() => void} fn
 * @returns {() => void} dispose - Stops future re-runs.
 */
export function effect(fn) {
  void fn
  throw new Error('Not implemented')
}
