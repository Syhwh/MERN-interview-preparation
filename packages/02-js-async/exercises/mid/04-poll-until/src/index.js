// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Error thrown when polling exceeds its time budget.
 */
export class TimeoutError extends Error {
  /** @param {string} [message] */
  constructor(message = 'pollUntil timed out') {
    super(message)
    this.name = 'TimeoutError'
  }
}

/**
 * Poll `fn` every `intervalMs` until it returns a truthy value, then resolve with it.
 * Reject with a `TimeoutError` if `timeoutMs` elapses first. `fn` may be sync or async.
 *
 * The first poll happens immediately (no initial wait). No timers are left pending
 * once the returned promise settles.
 *
 * @template T
 * @param {() => T | Promise<T>} fn
 * @param {{ intervalMs?: number, timeoutMs?: number }} [options]
 * @returns {Promise<T>}
 */
export function pollUntil(fn, options = {}) {
  throw new Error('Not implemented')
}
