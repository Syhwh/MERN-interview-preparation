// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Async iterator toolkit: paginate, mapAsync, filterAsync, takeAsync, merge.
 *
 * See README.md for the full contract.
 */

/**
 * Async generator over a cursor-paginated API. Fetches pages lazily — page N+1
 * is not requested until page N's items are consumed.
 */
export async function* paginate<T>(
  fetchPage: (cursor: unknown) => Promise<{ items: T[]; nextCursor: unknown }>,
): AsyncGenerator<T> {
  void fetchPage
  throw new Error('Not implemented')
}

/**
 * Map each value of `source` through `fn` (which may be sync or async).
 * Accepts any sync or async iterable.
 */
export async function* mapAsync<T, U>(
  source: AsyncIterable<T> | Iterable<T>,
  fn: (value: T) => U | Promise<U>,
): AsyncGenerator<U> {
  void source
  void fn
  throw new Error('Not implemented')
}

/**
 * Keep values of `source` for which `predicate` (sync or async) is truthy.
 * Accepts any sync or async iterable.
 */
export async function* filterAsync<T>(
  source: AsyncIterable<T> | Iterable<T>,
  predicate: (value: T) => unknown | Promise<unknown>,
): AsyncGenerator<T> {
  void source
  void predicate
  throw new Error('Not implemented')
}

/**
 * Yield at most the first `n` values of `source`, then stop and call the
 * source's `return()` for cleanup.
 */
export async function* takeAsync<T>(
  source: AsyncIterable<T> | Iterable<T>,
  n: number,
): AsyncGenerator<T> {
  void source
  void n
  throw new Error('Not implemented')
}

/**
 * Interleave many sources in settlement order, until all are exhausted. On
 * error, calls `return()` on remaining sources before propagating.
 */
export async function* merge<T>(
  ...sources: Array<AsyncIterable<T> | Iterable<T>>
): AsyncGenerator<T> {
  void sources
  throw new Error('Not implemented')
}
