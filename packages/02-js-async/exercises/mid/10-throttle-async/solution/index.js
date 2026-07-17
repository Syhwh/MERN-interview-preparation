/**
 * Create a concurrency limiter. See README.md for the full contract.
 */
export function createLimiter(maxConcurrency) {
  if (!Number.isInteger(maxConcurrency) || maxConcurrency < 1) {
    throw new RangeError('maxConcurrency must be a positive integer')
  }

  let active = 0
  /** @type {Array<{ task: Function, resolve: Function, reject: Function }>} */
  const queue = []

  const next = () => {
    if (active >= maxConcurrency || queue.length === 0) return
    active++
    const { task, resolve, reject } = queue.shift()
    // Promise.resolve().then(task) normalizes sync return/throw into a promise.
    Promise.resolve()
      .then(task)
      .then(resolve, reject)
      .finally(() => {
        active--
        next() // a slot freed — pull the next queued task
      })
  }

  return function limit(task) {
    return new Promise((resolve, reject) => {
      queue.push({ task, resolve, reject })
      next()
    })
  }
}
