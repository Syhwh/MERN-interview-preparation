// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Error thrown when an operation exceeds its time budget.
 */
export class TimeoutError extends Error {
  /** @param {string} [message] */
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
 *
 * @template T
 * @param {Promise<T> | (() => Promise<T>)} promiseOrFn
 * @param {number} ms
 * @param {string} [message]
 * @returns {Promise<T>}
 */
export function withTimeout(promiseOrFn, ms, message) {
  throw new Error('Not implemented')
}
