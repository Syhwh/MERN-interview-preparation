// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Async iteration — sync/async generators, `for await...of`, lazy pull, cleanup.
 * See README.md for the full contract.
 */

/**
 * Sync generator over the half-open integer range `[start, end)`: yields
 * `start, start+1, …, end-1`, and nothing when `end <= start`. Each call returns
 * a fresh iterator. Bounds must be integers (validated when iteration begins).
 *
 * @param {number} start  inclusive lower bound
 * @param {number} end    exclusive upper bound
 * @returns {Generator<number>}
 */
export function* range(start, end) {
  throw new Error('Not implemented')
}

/**
 * Async generator that yields each value of the sync-iterable `values` after a
 * `delayMs` delay — the delay precedes each yield, so a consumer observes one
 * value per `delayMs` tick. `values` must be a sync iterable; `delayMs` a
 * non-negative integer (both validated when iteration begins).
 *
 * @template T
 * @param {Iterable<T>} values
 * @param {number} [delayMs]  milliseconds to wait before each yield (default 0)
 * @returns {AsyncGenerator<T>}
 */
export async function* asyncFrom(values, delayMs = 0) {
  throw new Error('Not implemented')
}

/**
 * Drain an async iterable into an array by consuming it with `for await...of`.
 * The argument must be an async iterable (have `Symbol.asyncIterator`); a plain
 * array is not one, and a non-async-iterable rejects with a `TypeError`.
 *
 * @template T
 * @param {AsyncIterable<T>} asyncIterable
 * @returns {Promise<T[]>}
 */
export async function collect(asyncIterable) {
  throw new Error('Not implemented')
}

/**
 * Lazily map an async iterable through a synchronous `fn`, yielding `fn(value)`
 * for each value in order. Must stay lazy: pulling one value from the result
 * pulls exactly one value from the source (no read-ahead). Rejects with a
 * `TypeError` if the source is not an async iterable or `fn` is not a function.
 *
 * @template T, U
 * @param {AsyncIterable<T>} asyncIterable
 * @param {(value: T) => U} fn
 * @returns {AsyncGenerator<U>}
 */
export async function* mapAsync(asyncIterable, fn) {
  throw new Error('Not implemented')
}

/**
 * Yield the first `n` values of an async iterable, then stop — and CLOSE the
 * source by calling its iterator's `return()` (if present) so it can run its
 * cleanup. `n` must be a non-negative integer; `n === 0` yields nothing and
 * leaves the source untouched. A non-async-iterable source rejects with a
 * `TypeError`.
 *
 * @template T
 * @param {AsyncIterable<T>} asyncIterable
 * @param {number} n
 * @returns {AsyncGenerator<T>}
 */
export async function* take(asyncIterable, n) {
  throw new Error('Not implemented')
}
