// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Wrap `fn` so concurrent calls sharing the same key reuse a single in-flight promise.
 *
 * Once the shared promise settles, its entry is cleared, so the next call re-invokes
 * `fn`. Rejections are not cached. Keys default to the first argument.
 *
 * @template {(...args: any[]) => Promise<any>} F
 * @param {F} fn
 * @param {(...args: Parameters<F>) => unknown} [keyFn] - Derive the dedupe key.
 * @returns {F}
 */
export function singleFlight(fn, keyFn) {
  throw new Error('Not implemented')
}
