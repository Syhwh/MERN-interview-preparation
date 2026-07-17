// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A robust reactive system: `signal`, `computed`, `effect`, plus `batch` and
 * `untracked`. Glitch-free, lazy, cached, with effect cleanup and dynamic
 * dependencies. See README.md for the full contract.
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

/** A cleanup function an effect may return, run before re-run and on dispose. */
export type Cleanup = () => void

/**
 * Create a writable reactive value.
 *
 * `set` accepts a next value or an updater `(prev) => next` (detected via
 * `typeof next === 'function'`; wrap a function value as `set(() => fn)`).
 * A write `Object.is`-equal to the current value notifies nobody.
 */
export function signal<T>(initial: T): Signal<T> {
  void initial
  throw new Error('Not implemented')
}

/**
 * Create a LAZY, CACHED derived value. It is not evaluated until first `.get()`,
 * caches its result, and recomputes only when a dependency actually changed.
 */
export function computed<T>(fn: () => T): ReadonlySignal<T> {
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `fn` immediately and re-run it when its (dynamically tracked) dependencies
 * change. `fn` may return a cleanup function, called before each re-run and on
 * dispose. Returns a `dispose()` that runs cleanup and halts all future re-runs.
 */
export function effect(fn: () => void | Cleanup): () => void {
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `fn`, coalescing all writes inside it: each affected effect runs at most
 * once, after `fn` returns. Batches may nest; the flush happens when the
 * outermost batch commits. Returns `fn`'s return value.
 */
export function batch<T>(fn: () => T): T {
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `fn` without subscribing the active observer to anything it reads. Returns
 * `fn`'s return value.
 */
export function untracked<T>(fn: () => T): T {
  void fn
  throw new Error('Not implemented')
}
