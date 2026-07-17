// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Debounce and throttle: the two classic call-rate limiters.
 *
 * See README.md for the full contract.
 */

/**
 * Debounce `fn` on the trailing edge: `fn` runs once, `waitMs` after the last
 * call, with that last call's arguments and `this`. Each call restarts the timer.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to debounce.
 * @param {number} waitMs - Quiet period, in milliseconds, before firing.
 * @returns {((...args: Parameters<F>) => void) & { cancel(): void }}
 */
export function debounce(fn, waitMs) {
  throw new Error('Not implemented')
}

/**
 * Throttle `fn` on the leading edge with one trailing call: the first call in an
 * idle period fires immediately, then at most one more call fires at the end of
 * the `waitMs` window (with the latest arguments and `this`).
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to throttle.
 * @param {number} waitMs - Minimum interval, in milliseconds, between invocations.
 * @returns {((...args: Parameters<F>) => void) & { cancel(): void }}
 */
export function throttle(fn, waitMs) {
  throw new Error('Not implemented')
}
