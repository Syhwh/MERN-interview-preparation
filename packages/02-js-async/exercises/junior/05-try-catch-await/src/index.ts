// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Turn thrown/rejected errors into plain result objects. See README.md for the
 * full contract.
 */

export type AttemptResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: unknown; kind: 'sync' | 'async' }

/**
 * Run `fn` and describe what happened, separating a synchronous throw from an
 * asynchronous rejection.
 */
export async function attempt<T>(fn: () => T | Promise<T>): Promise<AttemptResult<T>> {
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
 */
export async function withCleanup<T>(
  task: () => T | Promise<T>,
  cleanup: () => void | Promise<void>,
): Promise<T> {
  // TODO: use try/finally. `return await task()` in the try; `await cleanup()`
  // in the finally so it runs whether the task succeeds or fails — and do not
  // catch, so the task's original error still propagates.
  void task
  void cleanup
  throw new Error('Not implemented')
}
