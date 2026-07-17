// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A FIFO task queue that runs one task at a time (concurrency 1).
 */
export class TaskQueue {
  /**
   * Enqueue a task. Returns a promise that settles with that task's result.
   * A rejected task rejects only its own promise; the queue keeps running.
   *
   * @template T
   * @param {() => Promise<T> | T} task
   * @returns {Promise<T>}
   */
  add(task) {
    throw new Error('Not implemented')
  }

  /** Number of tasks not yet finished (queued + the one currently running). */
  get size() {
    throw new Error('Not implemented')
  }

  /**
   * Resolve when the queue has drained (no running task, nothing queued).
   * Resolves immediately if already idle.
   *
   * @returns {Promise<void>}
   */
  onIdle() {
    throw new Error('Not implemented')
  }
}
