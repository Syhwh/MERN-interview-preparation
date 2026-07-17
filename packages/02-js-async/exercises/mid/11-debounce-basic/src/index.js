// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Debounce `fn`: coalesce a burst of calls into a single invocation that fires
 * `waitMs` after the last call. See README.md for the full contract.
 *
 * The returned wrapper carries `.cancel()`, `.flush()`, and `.pending()`. The
 * trailing invocation uses the LAST args and `this`; the wrapper returns the most
 * recent actual result of `fn` (or `undefined` before the first invocation).
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to debounce.
 * @param {number} waitMs - Idle time (ms) after the last call before firing.
 * @param {object} [options]
 * @param {boolean} [options.leading] - Fire on the leading edge of a burst (default false).
 * @returns {((...args: Parameters<F>) => ReturnType<F> | undefined) & {
 *   cancel(): void,
 *   flush(): ReturnType<F> | undefined,
 *   pending(): boolean,
 * }}
 */
export function debounce(fn, waitMs, options = {}) {
  void fn
  void waitMs
  void options
  throw new Error('Not implemented')
}
