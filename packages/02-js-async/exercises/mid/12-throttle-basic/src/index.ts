// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Throttle `fn`: allow at most one call per `waitMs` window. The leading edge always
 * fires; extra calls inside the window are suppressed and (if `trailing`) coalesced
 * into a single trailing call at the window's end. See README.md for the full contract.
 *
 * This is a TIME-BASED rate limiter — NOT the concurrency limiter in `10-throttle-async`.
 */

type AnyFn = (...args: any[]) => any

export interface ThrottleOptions {
  /** Fire a trailing call at the window's end (default true). */
  trailing?: boolean
}

export interface Throttled<F extends AnyFn> {
  (this: ThisParameterType<F>, ...args: Parameters<F>): ReturnType<F> | undefined
  /** Cancel any scheduled trailing call and reset the window. */
  cancel(): void
}

export function throttle<F extends AnyFn>(
  fn: F,
  waitMs: number,
  options?: ThrottleOptions,
): Throttled<F> {
  void fn
  void waitMs
  void options
  throw new Error('Not implemented')
}
