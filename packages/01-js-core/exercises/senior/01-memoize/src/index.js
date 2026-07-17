// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Memoize `fn` with optional TTL expiry, LRU eviction, and custom key resolution.
 *
 * See README.md for the full contract.
 *
 * @template {(...args: any[]) => any} F
 * @param {F} fn - The function to memoize.
 * @param {object} [options]
 * @param {number} [options.ttlMs] - Entries with age >= ttlMs are recomputed (lazy).
 * @param {number} [options.maxSize] - LRU-evict beyond this many entries.
 * @param {(...args: Parameters<F>) => unknown} [options.resolver] - Custom cache-key fn.
 * @returns {F & { clear(): void, delete(...args: Parameters<F>): boolean, readonly size: number }}
 */
export function memoize(fn, options = {}) {
  throw new Error('Not implemented')
}
