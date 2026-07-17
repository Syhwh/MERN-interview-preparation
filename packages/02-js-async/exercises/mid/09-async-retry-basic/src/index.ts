// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Retry an async function a fixed number of times with a fixed delay.
 *
 * See README.md for the full contract.
 */

export interface RetryOptions {
  attempts?: number
  delayMs?: number
}

/**
 * Retry `fn` up to `attempts` times with a FIXED delay between tries.
 *
 * `fn` receives the 1-based attempt number. Resolves with the first successful result;
 * rejects with the LAST error after all attempts are exhausted. Sync throws are treated
 * like rejections. No delay is waited after the final attempt.
 */
export function retry<T>(
  fn: (attempt: number) => T | Promise<T>,
  options?: RetryOptions,
): Promise<T> {
  void fn
  void options
  throw new Error('Not implemented')
}
