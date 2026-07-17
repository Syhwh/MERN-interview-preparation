// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Create a concurrency limiter. The returned `limit(task)` runs at most
 * `maxConcurrency` tasks at once and queues the rest, preserving start order.
 * Each `limit(task)` call resolves (or rejects) with that task's outcome.
 *
 * @param {number} maxConcurrency - Positive integer.
 * @returns {<T>(task: () => Promise<T> | T) => Promise<T>}
 */
export function createLimiter(maxConcurrency) {
  throw new Error('Not implemented')
}
