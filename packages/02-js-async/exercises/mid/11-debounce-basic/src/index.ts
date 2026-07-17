// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Debounce `fn`: coalesce a burst of calls into a single invocation that fires
 * `waitMs` after the last call. See README.md for the full contract.
 */

type AnyFn = (...args: any[]) => any

export interface DebounceOptions {
  /** Fire on the leading edge of a burst (default false → trailing only). */
  leading?: boolean
}

export interface Debounced<F extends AnyFn> {
  (this: ThisParameterType<F>, ...args: Parameters<F>): ReturnType<F> | undefined
  /** Discard any pending trailing invocation. */
  cancel(): void
  /** Invoke a pending trailing call now; returns the most recent result. */
  flush(): ReturnType<F> | undefined
  /** Whether a trailing invocation is currently scheduled. */
  pending(): boolean
}

export function debounce<F extends AnyFn>(
  fn: F,
  waitMs: number,
  options?: DebounceOptions,
): Debounced<F> {
  void fn
  void waitMs
  void options
  throw new Error('Not implemented')
}
