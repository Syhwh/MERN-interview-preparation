// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Memoize `fn` with optional lazy TTL expiry and custom key resolution.
 *
 * No LRU here — the cache grows until you `clear()` or `delete(...)` (or entries
 * go stale under `ttlMs`). See README.md for the full contract.
 *
 * The default key distinguishes **primitive** arguments the way `SameValueZero`
 * does (`NaN` equals `NaN`, `+0` equals `-0`). Object/function arguments all
 * collapse to their `String()` tag under the default key, so pass a `resolver`
 * (e.g. `(user) => user.id`) to key object arguments meaningfully.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to memoize.
 * @param {object} [options]
 * @param {number} [options.ttlMs] - Entries with age >= ttlMs are recomputed (lazy).
 * @param {(this: unknown, ...args: Parameters<F>) => unknown} [options.resolver] - Custom cache-key fn.
 * @returns {F & { clear(): void, delete(...args: Parameters<F>): boolean, readonly size: number }}
 */
export function memoize(fn, options = {}) {
  void fn
  void options
  throw new Error('Not implemented')
}
