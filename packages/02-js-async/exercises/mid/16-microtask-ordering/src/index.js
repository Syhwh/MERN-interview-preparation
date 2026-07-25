// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Microtask ordering — observe and control the event loop's two queues.
 * See README.md for the full contract.
 */

/**
 * @typedef {'sync' | 'microtask' | 'then' | 'await' | 'macrotask'} StepKind
 */

/**
 * @typedef {object} Step
 * @property {StepKind} kind  how this step must be scheduled
 * @property {() => unknown} fn  thunk to run; its return value is what gets logged
 */

/**
 * Schedule every step according to its `kind` — 'sync' runs immediately,
 * 'microtask' via `queueMicrotask`, 'then' via a resolved promise's `.then`,
 * 'await' as an `await` resumption, 'macrotask' via `setTimeout(0)` — and resolve
 * with the log of return values in ACTUAL execution order.
 *
 * Validation is eager and synchronous: a malformed step throws a `TypeError`
 * before any fn runs or anything is scheduled. A throwing step fn rejects the
 * returned promise (recordOrder itself never throws mid-flight).
 *
 * @param {Step[]} steps
 * @returns {Promise<unknown[]>} the execution-order log
 */
export function recordOrder(steps) {
  throw new Error('Not implemented')
}

/**
 * Return a promise that resolves only after every microtask queued BEFORE this
 * call has run. Timers are never advanced — a pending `setTimeout(0)` stays
 * pending across the flush.
 *
 * @returns {Promise<void>}
 */
export function flushMicrotasks() {
  throw new Error('Not implemented')
}

/**
 * Run task thunks strictly one after another: each task starts only after the
 * previous one's result — including its whole microtask chain — has settled.
 * Resolves with the results in task order; rejects with the first task error
 * (later tasks never start).
 *
 * Invalid input (non-array, non-function element) throws a `TypeError`
 * synchronously, before any task runs.
 *
 * @template T
 * @param {Array<() => T | Promise<T>>} tasks
 * @returns {Promise<T[]>}
 */
export function runSequenced(tasks) {
  throw new Error('Not implemented')
}

/**
 * Schedule `fn` on the macrotask queue: it runs only after every pending
 * microtask — including chains they spawn — has drained. Returns a handle whose
 * `cancel()` prevents the run if it has not fired yet (`true` = prevented,
 * `false` = already ran or already cancelled). No timer may remain pending
 * after a successful cancel.
 *
 * @param {() => void} fn
 * @returns {{ cancel: () => boolean }}
 */
export function deferToMacrotask(fn) {
  throw new Error('Not implemented')
}
