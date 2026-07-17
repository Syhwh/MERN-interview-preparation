// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Retry with capped exponential backoff.
 *
 * See README.md for the full contract.
 */

/**
 * Rejection type for exhausted retries: `.attempts` is the total number of
 * calls made, `.cause` is the last underlying error.
 */
export class RetryError extends Error {
  attempts!: number
  override cause: unknown

  /**
   * @param attempts Total calls made (all failed).
   * @param cause The last underlying error.
   */
  constructor(attempts: number, cause: unknown) {
    super()
    void attempts
    void cause
    throw new Error('Not implemented')
  }
}

export interface RetryOptions {
  /** EXTRA attempts after the first (0 = single attempt). */
  retries?: number
  /** First backoff delay. */
  baseDelayMs?: number
  /** Exponential growth factor. */
  factor?: number
  /** Cap applied BEFORE jitter. */
  maxDelayMs?: number
  /** Maps the capped delay to the delay actually waited (default: identity). */
  jitter?: (computedDelay: number, attempt: number) => number
  /** Consulted after every failure; `false` → immediate rejection. */
  shouldRetry?: (error: unknown, attempt: number) => boolean
  /** Already aborted → reject with `signal.reason` without calling `fn`. */
  signal?: AbortSignal
  /** Fires before each backoff wait (never after the final failure). */
  onRetry?: (error: unknown, attempt: number, delayMs: number) => void
}

/**
 * Call `fn(attempt)` (1-based) until it succeeds, retrying failed attempts
 * with capped exponential backoff.
 *
 * @param fn Sync throws are treated as rejections.
 * @returns the first successful value; otherwise rejects with the underlying
 *   error (shouldRetry / abort) or a RetryError (exhausted).
 */
export function retry<R>(
  fn: (attempt: number) => R | Promise<R>,
  options: RetryOptions = {},
): Promise<R> {
  void fn
  void options
  throw new Error('Not implemented')
}
