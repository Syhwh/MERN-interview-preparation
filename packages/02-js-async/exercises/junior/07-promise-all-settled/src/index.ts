// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Combine multiple promises two ways — all-or-nothing, and collect-everything.
 * See README.md for the full contract.
 */

/**
 * Resolve with every value in INPUT order, or reject as soon as ANY input
 * rejects (with that first rejection reason).
 */
export function allOrNothing<T>(promises: Array<Promise<T> | T>): Promise<T[]> {
  // TODO: this is exactly what one built-in Promise combinator does.
  void promises
  throw new Error('Not implemented')
}

/**
 * Wait for EVERY input to settle — this never rejects — then split the outcomes
 * into `fulfilled` values and `rejected` reasons, each in input order.
 */
export async function collectResults<T>(
  promises: Array<Promise<T> | T>,
): Promise<{ fulfilled: T[]; rejected: unknown[] }> {
  // TODO: use the combinator that waits for all outcomes without rejecting,
  // then partition by each outcome's `status`.
  void promises
  throw new Error('Not implemented')
}
