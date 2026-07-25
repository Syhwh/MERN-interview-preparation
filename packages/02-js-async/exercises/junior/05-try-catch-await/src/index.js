// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Turn thrown/rejected errors into plain result objects. See README.md for the
 * full contract.
 */

/**
 * Run `fn` and describe what happened, separating a synchronous throw from an
 * asynchronous rejection.
 *
 * @template T
 * @param {() => T | Promise<T>} fn
 * @returns {Promise<{ ok: true, value: T } | { ok: false, error: unknown, kind: 'sync' | 'async' }>}
 */
export async function attempt(fn) {
  // TODO: call fn() inside a try/catch — a throw here is a SYNC failure, so
  // return { ok: false, error, kind: 'sync' } with the ORIGINAL error.
  // Then `await` the returned value in a second try/catch — a rejection there
  // is an ASYNC failure (kind: 'async'). On success return { ok: true, value }.
  void fn
  throw new Error('Not implemented')
}

/**
 * Run `task`, then always run and await `cleanup` (success AND failure), and
 * resolve with the task's value or reject with its original error.
 *
 * @template T
 * @param {() => T | Promise<T>} task
 * @param {() => void | Promise<void>} cleanup
 * @returns {Promise<T>}
 */
export async function withCleanup(task, cleanup) {
  // TODO: use try/finally. `return await task()` in the try; `await cleanup()`
  // in the finally so it runs whether the task succeeds or fails — and do not
  // catch, so the task's original error still propagates.
  void task
  void cleanup
  throw new Error('Not implemented')
}
