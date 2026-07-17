// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Rejection type for exhausted retries: `.attempts` is the total number of
 * calls made, `.cause` is the last underlying error.
 */
export class RetryError extends Error {
  /**
   * @param {number} attempts - Total calls made (all failed).
   * @param {unknown} cause - The last underlying error.
   */
  constructor(attempts, cause) {
    throw new Error('Not implemented')
  }
}

/**
 * Call `fn(attempt)` (1-based) until it succeeds, retrying failed attempts
 * with capped exponential backoff. See README.md for the full contract.
 *
 * @template R
 * @param {(attempt: number) => R | Promise<R>} fn - Sync throws are treated as rejections.
 * @param {object} [options]
 * @param {number} [options.retries=3] - EXTRA attempts after the first (0 = single attempt).
 * @param {number} [options.baseDelayMs=100] - First backoff delay.
 * @param {number} [options.factor=2] - Exponential growth factor.
 * @param {number} [options.maxDelayMs=Infinity] - Cap applied BEFORE jitter.
 * @param {(computedDelay: number, attempt: number) => number} [options.jitter]
 *   Maps the capped delay to the delay actually waited (default: identity).
 *   Injectable for deterministic tests; production callers pass full jitter.
 * @param {(error: unknown, attempt: number) => boolean} [options.shouldRetry]
 *   Consulted after every failure; `false` → immediate rejection with the
 *   underlying error (not RetryError). Default: always retry.
 * @param {AbortSignal} [options.signal] - Already aborted → reject with
 *   `signal.reason` without calling `fn`; abort mid-wait rejects promptly and
 *   clears the pending timer.
 * @param {(error: unknown, attempt: number, delayMs: number) => void} [options.onRetry]
 *   Fires before each backoff wait (never after the final failure).
 * @returns {Promise<R>} the first successful value; otherwise rejects with the
 *   underlying error (shouldRetry / abort) or a RetryError (exhausted).
 */
export function retry(fn, options = {}) {
  throw new Error('Not implemented')
}
