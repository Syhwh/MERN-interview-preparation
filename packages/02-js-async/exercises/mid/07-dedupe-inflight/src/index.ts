// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Deduplicate concurrent calls sharing the same key onto a single in-flight promise.
 *
 * See README.md for the full contract.
 */

/**
 * Wrap `fn` so concurrent calls sharing the same key reuse a single in-flight promise.
 *
 * Once the shared promise settles, its entry is cleared, so the next call re-invokes
 * `fn`. Rejections are not cached. Keys default to the first argument.
 */
export function singleFlight<F extends (...args: any[]) => Promise<any>>(
  fn: F,
  keyFn?: (...args: Parameters<F>) => unknown,
): F {
  void fn
  void keyFn
  throw new Error('Not implemented')
}
