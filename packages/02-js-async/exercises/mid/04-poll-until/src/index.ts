// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Poll a function until it returns truthy, or reject with `TimeoutError`.
 *
 * See README.md for the full contract.
 */

/**
 * Error thrown when polling exceeds its time budget.
 */
export class TimeoutError extends Error {
  constructor(message = 'pollUntil timed out') {
    super(message)
    this.name = 'TimeoutError'
  }
}

export interface PollUntilOptions {
  intervalMs?: number
  timeoutMs?: number
}

/**
 * Poll `fn` every `intervalMs` until it returns a truthy value, then resolve with it.
 * Reject with a `TimeoutError` if `timeoutMs` elapses first. `fn` may be sync or async.
 *
 * The first poll happens immediately (no initial wait). No timers are left pending
 * once the returned promise settles.
 */
export function pollUntil<T>(
  fn: () => T | Promise<T>,
  options?: PollUntilOptions,
): Promise<T> {
  void fn
  void options
  throw new Error('Not implemented')
}
