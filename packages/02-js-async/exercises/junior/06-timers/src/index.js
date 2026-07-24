// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Promises over timers: a delay, a race-based timeout, and a one-shot poll.
 * See README.md for the full contract.
 */

/**
 * Resolve (with undefined) after `ms` milliseconds.
 *
 * @param {number} ms
 * @returns {Promise<void>}
 */
export function delay(ms) {
  // TODO: return `new Promise(...)` and hand `resolve` to setTimeout.
  void ms
  throw new Error('Not implemented')
}

/**
 * Resolve with `promise`'s value if it settles within `ms`, otherwise reject
 * with `new Error('timeout')`.
 *
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @returns {Promise<T>}
 */
export function timeout(promise, ms) {
  // TODO: build a second promise that rejects with new Error('timeout') after
  // `ms` (setTimeout), and Promise.race it against `promise`. Clear the timer
  // once the race settles so the loser's timeout does not leak.
  void promise
  void ms
  throw new Error('Not implemented')
}

/**
 * Resolve with `check()`'s result after `ms` milliseconds.
 *
 * @template T
 * @param {() => T} check
 * @param {number} ms
 * @returns {Promise<T>}
 */
export function pollOnce(check, ms) {
  // TODO: return `new Promise(...)`; inside setTimeout, resolve with check().
  void check
  void ms
  throw new Error('Not implemented')
}
