// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Retry `fn` up to `attempts` times with a FIXED delay between tries.
 *
 * `fn` receives the 1-based attempt number. Resolves with the first successful result;
 * rejects with the LAST error after all attempts are exhausted. Sync throws are treated
 * like rejections. No delay is waited after the final attempt.
 *
 * @template T
 * @param {(attempt: number) => T | Promise<T>} fn
 * @param {{ attempts?: number, delayMs?: number }} [options]
 * @returns {Promise<T>}
 */
export function retry(fn, options = {}) {
  throw new Error('Not implemented')
}
