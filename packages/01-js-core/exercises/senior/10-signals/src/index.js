// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A robust reactive system: `signal`, `computed`, `effect`, plus `batch` and
 * `untracked`. Glitch-free, lazy, cached, with effect cleanup and dynamic
 * dependencies. See README.md for the full contract.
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
 * `set` accepts a next value or an updater `(prev) => next` (detected via
 * `typeof next === 'function'`; wrap a function value as `set(() => fn)`).
 * A write `Object.is`-equal to the current value notifies nobody.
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
 * Create a LAZY, CACHED derived value. It is not evaluated until first `.get()`,
 * caches its result, and recomputes only when a dependency actually changed.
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
 * Run `fn` immediately and re-run it when its (dynamically tracked) dependencies
 * change. `fn` may return a cleanup function, called before each re-run and on
 * dispose. Returns a `dispose()` that runs cleanup and halts all future re-runs.
 *
 * @param {() => void | (() => void)} fn
 * @returns {() => void} dispose
 */
export function effect(fn) {
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `fn`, coalescing all writes inside it: each affected effect runs at most
 * once, after `fn` returns. Batches may nest; the flush happens when the
 * outermost batch commits. Returns `fn`'s return value.
 *
 * @template T
 * @param {() => T} fn
 * @returns {T}
 */
export function batch(fn) {
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `fn` without subscribing the active observer to anything it reads. Returns
 * `fn`'s return value.
 *
 * @template T
 * @param {() => T} fn
 * @returns {T}
 */
export function untracked(fn) {
  void fn
  throw new Error('Not implemented')
}
