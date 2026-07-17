// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Memoize `fn` with optional lazy TTL expiry and custom key resolution.
 *
 * No LRU here — the cache grows until you `clear()` or `delete(...)` (or entries
 * go stale under `ttlMs`). See README.md for the full contract.
 */

type AnyFn = (...args: any[]) => any

export interface MemoizeOptions<F extends AnyFn> {
  /** Entries with age >= ttlMs are recomputed (lazy). */
  ttlMs?: number
  /** Custom cache-key function. */
  resolver?: (this: unknown, ...args: Parameters<F>) => unknown
}

export type Memoized<F extends AnyFn> = F & {
  clear(): void
  delete(...args: Parameters<F>): boolean
  readonly size: number
}

export function memoize<F extends AnyFn>(
  fn: F,
  options?: MemoizeOptions<F>,
): Memoized<F> {
  void fn
  void options
  throw new Error('Not implemented')
}
