// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Combinators over collections of promises: settle-all, first-successful, keyed-all.
 *
 * See README.md for the full contract.
 */

/**
 * Settle every input and partition outcomes into fulfilled values and rejection reasons,
 * each bucket in input order.
 */
export function settleAll<T>(
  promises: Iterable<T | Promise<T>>,
): Promise<{ fulfilled: T[]; rejected: unknown[] }> {
  void promises
  throw new Error('Not implemented')
}

/**
 * Resolve with the first input that fulfills. If every input rejects, reject with an
 * `AggregateError` carrying all reasons.
 */
export function firstSuccessful<T>(
  promises: Iterable<T | Promise<T>>,
): Promise<T> {
  void promises
  throw new Error('Not implemented')
}

/**
 * Resolve an object whose values are promises into an object of resolved values,
 * preserving keys.
 */
export function allKeyed(
  obj: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  void obj
  throw new Error('Not implemented')
}
