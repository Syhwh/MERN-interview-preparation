// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Settle every input and partition outcomes into fulfilled values and rejection reasons,
 * each bucket in input order.
 *
 * @template T
 * @param {Iterable<T | Promise<T>>} promises
 * @returns {Promise<{ fulfilled: T[], rejected: unknown[] }>}
 */
export function settleAll(promises) {
  throw new Error('Not implemented')
}

/**
 * Resolve with the first input that fulfills. If every input rejects, reject with an
 * `AggregateError` carrying all reasons.
 *
 * @template T
 * @param {Iterable<T | Promise<T>>} promises
 * @returns {Promise<T>}
 */
export function firstSuccessful(promises) {
  throw new Error('Not implemented')
}

/**
 * Resolve an object whose values are promises into an object of resolved values,
 * preserving keys.
 *
 * @param {Record<string, unknown>} obj
 * @returns {Promise<Record<string, unknown>>}
 */
export function allKeyed(obj) {
  throw new Error('Not implemented')
}
