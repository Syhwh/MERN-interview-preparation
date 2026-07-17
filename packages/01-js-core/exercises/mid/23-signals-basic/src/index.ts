// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A minimal reactive core: `signal`, `computed`, and `effect` with AUTOMATIC
 * dependency tracking. See README.md for the full contract.
 */

export interface Signal<T> {
  /** Read the current value (subscribes the active observer). */
  get(): T
  /** Write a value, or an updater fn `(prev) => next`. */
  set(next: T | ((prev: T) => T)): void
}

export interface ReadonlySignal<T> {
  /** Read the derived value (subscribes the active observer). */
  get(): T
}

/**
 * Create a writable reactive value.
 *
 * `set` accepts either a next value or an updater function `(prev) => next`.
 * (If you need to STORE a function value, wrap it: `set(() => myFn)`.)
 * Writing a value `Object.is`-equal to the current one does NOT notify.
 */
export function signal<T>(initial: T): Signal<T> {
  void initial
  throw new Error('Not implemented')
}

/**
 * Create a read-only derived value. `fn` is re-run when any signal/computed it
 * READ during its last run changes; `.get()` reflects the latest derived value.
 */
export function computed<T>(fn: () => T): ReadonlySignal<T> {
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `fn` immediately, then re-run it whenever any signal/computed it READ
 * during its last run changes. Returns a `dispose()` that stops future re-runs.
 */
export function effect(fn: () => void): () => void {
  void fn
  throw new Error('Not implemented')
}
