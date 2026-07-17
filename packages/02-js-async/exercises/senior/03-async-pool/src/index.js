// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Run `worker` over `items` with at most `limit` workers in flight, resolving
 * with results in INPUT order. Consumes `items` lazily (one pull per free
 * slot) and fails fast on the first rejection or synchronous throw.
 * See README.md for the full contract.
 *
 * @template T, R
 * @param {number} limit - Max workers in flight; positive integer or synchronous TypeError.
 * @param {Iterable<T>} items - Any sync iterable; pulled lazily, never materialized.
 * @param {(item: T, index: number) => R | Promise<R>} worker
 * @returns {Promise<R[]>} results in input order.
 */
export function asyncPool(limit, items, worker) {
  throw new Error('Not implemented')
}

/**
 * Same bounded, lazy, ordered behavior as `asyncPool`, but never rejects:
 * resolves with allSettled-style records and keeps consuming after failures.
 *
 * @template T, R
 * @param {number} limit - Max workers in flight; positive integer or synchronous TypeError.
 * @param {Iterable<T>} items
 * @param {(item: T, index: number) => R | Promise<R>} worker
 * @returns {Promise<Array<{ status: 'fulfilled', value: R } | { status: 'rejected', reason: unknown }>>}
 */
export function asyncPoolSettled(limit, items, worker) {
  throw new Error('Not implemented')
}
