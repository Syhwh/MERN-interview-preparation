const KINDS = new Set(['sync', 'microtask', 'then', 'await', 'macrotask'])

/**
 * Schedule each step by its kind and resolve with the actual execution-order log.
 * See README.md for the full contract.
 */
export function recordOrder(steps) {
  if (!Array.isArray(steps)) {
    throw new TypeError('recordOrder: steps must be an array')
  }
  // Eager validation: nothing runs or gets scheduled if any step is malformed.
  for (const step of steps) {
    if (step === null || typeof step !== 'object') {
      throw new TypeError('recordOrder: each step must be a { kind, fn } object')
    }
    if (!KINDS.has(step.kind)) {
      throw new TypeError(`recordOrder: unknown kind "${String(step.kind)}"`)
    }
    if (typeof step.fn !== 'function') {
      throw new TypeError('recordOrder: step.fn must be a function')
    }
  }

  const log = []
  const pending = []
  const run = (fn) => {
    log.push(fn())
  }

  // The loop itself is synchronous, so every job below is ENQUEUED in input order.
  // The engine then drains them by tier: sync now, the one shared microtask queue
  // (queueMicrotask / .then / await-resumption, FIFO), then the timer queue.
  for (const { kind, fn } of steps) {
    switch (kind) {
      case 'sync':
        // Executor runs synchronously; a throw becomes a rejection, not a sync throw.
        pending.push(
          new Promise((resolve) => {
            run(fn)
            resolve()
          }),
        )
        break
      case 'microtask':
        pending.push(
          new Promise((resolve, reject) => {
            queueMicrotask(() => {
              try {
                run(fn)
                resolve()
              } catch (err) {
                reject(err)
              }
            })
          }),
        )
        break
      case 'then':
        pending.push(Promise.resolve().then(() => run(fn)))
        break
      case 'await':
        // `await` on a non-thenable costs exactly one microtask — same queue,
        // same FIFO position as a .then reaction registered at this moment.
        pending.push(
          (async () => {
            await undefined
            run(fn)
          })(),
        )
        break
      case 'macrotask':
        pending.push(
          new Promise((resolve, reject) => {
            setTimeout(() => {
              try {
                run(fn)
                resolve()
              } catch (err) {
                reject(err)
              }
            }, 0)
          }),
        )
        break
    }
  }

  return Promise.all(pending).then(() => log)
}

/**
 * Resolve after every microtask that was queued before this call has run.
 * The microtask queue is FIFO, so one job queued now runs after all of them.
 * Timers are untouched — this never advances the macrotask queue.
 */
export function flushMicrotasks() {
  return new Promise((resolve) => {
    queueMicrotask(resolve)
  })
}

/**
 * Run task thunks strictly one after another: each starts only after the previous
 * one's result has settled (await-per-iteration, never `map` + `Promise.all`).
 */
export function runSequenced(tasks) {
  if (!Array.isArray(tasks)) {
    throw new TypeError('runSequenced: tasks must be an array')
  }
  for (const task of tasks) {
    if (typeof task !== 'function') {
      throw new TypeError('runSequenced: every task must be a function')
    }
  }
  // Validation above throws synchronously (programmer error); the run itself is async.
  return (async () => {
    const results = []
    for (const task of tasks) {
      // `await` inside the loop is the whole point: it parks this function and
      // lets the previous task's microtasks drain before the next task starts.
      results.push(await task())
    }
    return results
  })()
}

/**
 * Schedule `fn` on the macrotask queue — it runs after every pending microtask,
 * including chains they spawn. Returns a handle whose `cancel()` prevents the run
 * if it has not happened yet (true = prevented, false = already ran/cancelled).
 */
export function deferToMacrotask(fn) {
  if (typeof fn !== 'function') {
    throw new TypeError('deferToMacrotask: fn must be a function')
  }
  let pending = true
  const timer = setTimeout(() => {
    pending = false
    fn()
  }, 0)
  return {
    cancel() {
      if (!pending) return false
      pending = false
      clearTimeout(timer)
      return true
    },
  }
}
