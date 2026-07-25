// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Microtask ordering — observe and control the event loop's two queues.
 * See README.md for the full contract.
 */

export type StepKind = 'sync' | 'microtask' | 'then' | 'await' | 'macrotask'

export interface Step {
  /** How this step must be scheduled. */
  kind: StepKind
  /** Thunk to run; its return value is what gets logged. */
  fn: () => unknown
}

export interface DeferHandle {
  /** Prevent the deferred run if it has not fired yet. `true` = prevented. */
  cancel(): boolean
}

/**
 * Schedule every step according to its `kind` — 'sync' runs immediately,
 * 'microtask' via `queueMicrotask`, 'then' via a resolved promise's `.then`,
 * 'await' as an `await` resumption, 'macrotask' via `setTimeout(0)` — and resolve
 * with the log of return values in ACTUAL execution order.
 *
 * Validation is eager and synchronous: a malformed step throws a `TypeError`
 * before any fn runs or anything is scheduled. A throwing step fn rejects the
 * returned promise (recordOrder itself never throws mid-flight).
 */
export function recordOrder(steps: Step[]): Promise<unknown[]> {
  void steps
  throw new Error('Not implemented')
}

/**
 * Return a promise that resolves only after every microtask queued BEFORE this
 * call has run. Timers are never advanced — a pending `setTimeout(0)` stays
 * pending across the flush.
 */
export function flushMicrotasks(): Promise<void> {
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
 */
export function runSequenced<T>(tasks: Array<() => T | Promise<T>>): Promise<T[]> {
  void tasks
  throw new Error('Not implemented')
}

/**
 * Schedule `fn` on the macrotask queue: it runs only after every pending
 * microtask — including chains they spawn — has drained. Returns a handle whose
 * `cancel()` prevents the run if it has not fired yet (`true` = prevented,
 * `false` = already ran or already cancelled). No timer may remain pending
 * after a successful cancel.
 */
export function deferToMacrotask(fn: () => void): DeferHandle {
  void fn
  throw new Error('Not implemented')
}
