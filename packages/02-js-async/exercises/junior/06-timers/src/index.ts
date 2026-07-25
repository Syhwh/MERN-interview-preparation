// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Promises over timers: a delay, a race-based timeout, and a one-shot poll.
 * See README.md for the full contract.
 */

/**
 * Resolve (with undefined) after `ms` milliseconds.
 */
export function delay(ms: number): Promise<void> {
  // TODO: return `new Promise(...)` and hand `resolve` to setTimeout.
  void ms
  throw new Error('Not implemented')
}

/**
 * Resolve with `promise`'s value if it settles within `ms`, otherwise reject
 * with `new Error('timeout')`.
 */
export function timeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  // TODO: build a second promise that rejects with new Error('timeout') after
  // `ms` (setTimeout), and Promise.race it against `promise`. Clear the timer
  // once the race settles so the loser's timeout does not leak.
  void promise
  void ms
  throw new Error('Not implemented')
}

/**
 * Resolve with `check()`'s result after `ms` milliseconds.
 */
export function pollOnce<T>(check: () => T, ms: number): Promise<T> {
  // TODO: return `new Promise(...)`; inside setTimeout, resolve with check().
  void check
  void ms
  throw new Error('Not implemented')
}
