// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A concurrency limiter that runs at most N tasks at once and queues the rest.
 *
 * See README.md for the full contract.
 */

/**
 * Create a concurrency limiter. The returned `limit(task)` runs at most
 * `maxConcurrency` tasks at once and queues the rest, preserving start order.
 * Each `limit(task)` call resolves (or rejects) with that task's outcome.
 */
export function createLimiter(
  maxConcurrency: number,
): <T>(task: () => Promise<T> | T) => Promise<T> {
  void maxConcurrency
  throw new Error('Not implemented')
}
