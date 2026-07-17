// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Throttle `fn`: allow at most one call per `waitMs` window. The leading edge always
 * fires; extra calls inside the window are suppressed and (if `trailing`) coalesced
 * into a single trailing call at the window's end, using the LAST args and `this`.
 *
 * This is a TIME-BASED rate limiter — NOT the concurrency limiter in
 * `10-throttle-async`. See README.md for the full contract and the contrast.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to throttle.
 * @param {number} waitMs - Minimum time (ms) between invocations.
 * @param {object} [options]
 * @param {boolean} [options.trailing] - Fire a trailing call at window end (default true).
 * @returns {((...args: Parameters<F>) => ReturnType<F> | undefined) & { cancel(): void }}
 */
export function throttle(fn, waitMs, options = {}) {
  void fn
  void waitMs
  void options
  throw new Error('Not implemented')
}
