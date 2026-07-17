// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Debounce and throttle: the two classic call-rate limiters.
 *
 * See README.md for the full contract.
 */

type AnyFn = (...args: any[]) => any

/** A rate-limited wrapper with a `cancel()` that drops any pending call. */
export type RateLimited<F extends AnyFn> = ((...args: Parameters<F>) => void) & {
  cancel(): void
}

/**
 * Debounce `fn` on the trailing edge: `fn` runs once, `waitMs` after the last
 * call, with that last call's arguments and `this`. Each call restarts the timer.
 */
export function debounce<F extends AnyFn>(fn: F, waitMs: number): RateLimited<F> {
  void fn
  void waitMs
  throw new Error('Not implemented')
}

/**
 * Throttle `fn` on the leading edge with one trailing call: the first call in an
 * idle period fires immediately, then at most one more call fires at the end of
 * the `waitMs` window (with the latest arguments and `this`).
 */
export function throttle<F extends AnyFn>(fn: F, waitMs: number): RateLimited<F> {
  void fn
  void waitMs
  throw new Error('Not implemented')
}
