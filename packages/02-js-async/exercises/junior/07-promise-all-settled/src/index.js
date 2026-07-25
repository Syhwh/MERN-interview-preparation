// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Combine multiple promises two ways — all-or-nothing, and collect-everything.
 * See README.md for the full contract.
 */

/**
 * Resolve with every value in INPUT order, or reject as soon as ANY input
 * rejects (with that first rejection reason).
 *
 * @template T
 * @param {Array<Promise<T> | T>} promises
 * @returns {Promise<T[]>}
 */
export function allOrNothing(promises) {
  // TODO: this is exactly what one built-in Promise combinator does.
  void promises
  throw new Error('Not implemented')
}

/**
 * Wait for EVERY input to settle — this never rejects — then split the outcomes
 * into `fulfilled` values and `rejected` reasons, each in input order.
 *
 * @template T
 * @param {Array<Promise<T> | T>} promises
 * @returns {Promise<{ fulfilled: T[], rejected: unknown[] }>}
 */
export async function collectResults(promises) {
  // TODO: use the combinator that waits for all outcomes without rejecting,
  // then partition by each outcome's `status`.
  void promises
  throw new Error('Not implemented')
}
