// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Memoize `fn` with optional TTL expiry, LRU eviction, and custom key resolution.
 *
 * See README.md for the full contract.
 */

type AnyFn = (...args: any[]) => any

export interface MemoizeOptions<F extends AnyFn> {
  /** Entries with age >= ttlMs are recomputed (lazy). */
  ttlMs?: number
  /** LRU-evict beyond this many entries. */
  maxSize?: number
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
