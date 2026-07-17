// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Promise combinators implemented from scratch. `new Promise` is allowed as the
 * return vehicle; the native combinators (Promise.all/allSettled/any/race) are not.
 * Every function accepts ANY sync iterable; entries may be promises, thenables,
 * or plain values. See README.md for the full contract.
 */

/**
 * Fulfills with all values in INPUT order; rejects with the first rejection
 * reason (fail-fast). Empty iterable → resolves `[]`.
 *
 * @param {Iterable<unknown>} iterable
 * @returns {Promise<unknown[]>}
 */
export function all(iterable) {
  throw new Error('Not implemented')
}

/**
 * Fulfills with `{status:'fulfilled', value}` / `{status:'rejected', reason}`
 * records in input order. Never rejects. Empty iterable → resolves `[]`.
 *
 * @param {Iterable<unknown>} iterable
 * @returns {Promise<Array<{ status: 'fulfilled', value: unknown } | { status: 'rejected', reason: unknown }>>}
 */
export function allSettled(iterable) {
  throw new Error('Not implemented')
}

/**
 * Fulfills with the first fulfillment. If ALL entries reject, rejects with an
 * AggregateError whose `.errors` is in input order. Empty iterable → rejects
 * with an AggregateError immediately.
 *
 * @param {Iterable<unknown>} iterable
 * @returns {Promise<unknown>}
 */
export function any(iterable) {
  throw new Error('Not implemented')
}

/**
 * Settles exactly like the first entry to settle (value or reason).
 * Empty iterable → forever pending.
 *
 * @param {Iterable<unknown>} iterable
 * @returns {Promise<unknown>}
 */
export function race(iterable) {
  throw new Error('Not implemented')
}
