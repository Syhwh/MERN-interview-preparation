// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Async generator over a cursor-paginated API. Fetches pages lazily — page N+1
 * is not requested until page N's items are consumed.
 *
 * See README.md for the full contract.
 *
 * @template T
 * @param {(cursor: unknown) => Promise<{ items: T[], nextCursor: unknown }>} fetchPage
 * @returns {AsyncGenerator<T>}
 */
export async function* paginate(fetchPage) {
  throw new Error('Not implemented')
}

/**
 * Map each value of `source` through `fn` (which may be sync or async).
 * Accepts any sync or async iterable.
 *
 * @template T, U
 * @param {AsyncIterable<T> | Iterable<T>} source
 * @param {(value: T) => U | Promise<U>} fn
 * @returns {AsyncGenerator<U>}
 */
export async function* mapAsync(source, fn) {
  throw new Error('Not implemented')
}

/**
 * Keep values of `source` for which `predicate` (sync or async) is truthy.
 * Accepts any sync or async iterable.
 *
 * @template T
 * @param {AsyncIterable<T> | Iterable<T>} source
 * @param {(value: T) => unknown | Promise<unknown>} predicate
 * @returns {AsyncGenerator<T>}
 */
export async function* filterAsync(source, predicate) {
  throw new Error('Not implemented')
}

/**
 * Yield at most the first `n` values of `source`, then stop and call the
 * source's `return()` for cleanup.
 *
 * @template T
 * @param {AsyncIterable<T> | Iterable<T>} source
 * @param {number} n
 * @returns {AsyncGenerator<T>}
 */
export async function* takeAsync(source, n) {
  throw new Error('Not implemented')
}

/**
 * Interleave many sources in settlement order, until all are exhausted. On
 * error, calls `return()` on remaining sources before propagating.
 *
 * @template T
 * @param {...(AsyncIterable<T> | Iterable<T>)} sources
 * @returns {AsyncGenerator<T>}
 */
export async function* merge(...sources) {
  throw new Error('Not implemented')
}
