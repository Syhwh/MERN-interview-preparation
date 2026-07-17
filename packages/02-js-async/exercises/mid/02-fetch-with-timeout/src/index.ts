// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Race a promise against a timeout, rejecting with a `TimeoutError` if it elapses.
 *
 * See README.md for the full contract.
 */

/**
 * Error thrown when an operation exceeds its time budget.
 */
export class TimeoutError extends Error {
  constructor(message = 'Operation timed out') {
    super(message)
    this.name = 'TimeoutError'
  }
}

/**
 * Race a promise (or a lazy promise-producing function) against a timeout.
 *
 * Resolves/rejects with the underlying settlement if it wins; rejects with a
 * `TimeoutError` if `ms` elapses first. The timeout timer is always cleared.
 */
export function withTimeout<T>(
  promiseOrFn: Promise<T> | (() => Promise<T>),
  ms: number,
  message?: string,
): Promise<T> {
  void promiseOrFn
  void ms
  void message
  throw new Error('Not implemented')
}
