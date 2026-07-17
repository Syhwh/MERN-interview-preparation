/**
 * A FIFO task queue that runs one task at a time (concurrency 1).
 * See README.md for the full contract.
 */
export class TaskQueue {
  /** @type {Array<{ task: Function, resolve: Function, reject: Function }>} */
  #queue = []
  #running = false
  /** @type {Array<() => void>} */
  #idleResolvers = []

  add(task) {
    return new Promise((resolve, reject) => {
      this.#queue.push({ task, resolve, reject })
      this.#drain()
    })
  }

  get size() {
    return this.#queue.length + (this.#running ? 1 : 0)
  }

  onIdle() {
    if (!this.#running && this.#queue.length === 0) return Promise.resolve()
    return new Promise((resolve) => this.#idleResolvers.push(resolve))
  }

  async #drain() {
    if (this.#running) return // a drain loop is already in flight
    this.#running = true
    while (this.#queue.length > 0) {
      const { task, resolve, reject } = this.#queue.shift()
      try {
        resolve(await task())
      } catch (err) {
        // A task's failure settles only its own promise — the loop continues.
        reject(err)
      }
    }
    this.#running = false
    // Flush idle waiters; snapshot first so re-entrant onIdle() calls queue afresh.
    const waiters = this.#idleResolvers
    this.#idleResolvers = []
    for (const resolve of waiters) resolve()
  }
}
