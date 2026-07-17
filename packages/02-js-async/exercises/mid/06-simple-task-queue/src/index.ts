// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A FIFO task queue that runs one task at a time (concurrency 1).
 *
 * See README.md for the full contract.
 */
export class TaskQueue {
  /**
   * Enqueue a task. Returns a promise that settles with that task's result.
   * A rejected task rejects only its own promise; the queue keeps running.
   */
  add<T>(task: () => Promise<T> | T): Promise<T> {
    void task
    throw new Error('Not implemented')
  }

  /** Number of tasks not yet finished (queued + the one currently running). */
  get size(): number {
    throw new Error('Not implemented')
  }

  /**
   * Resolve when the queue has drained (no running task, nothing queued).
   * Resolves immediately if already idle.
   */
  onIdle(): Promise<void> {
    throw new Error('Not implemented')
  }
}
