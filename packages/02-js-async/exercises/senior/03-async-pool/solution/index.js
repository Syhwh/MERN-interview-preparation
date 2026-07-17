function assertValidLimit(limit) {
  if (!Number.isInteger(limit) || limit <= 0) {
    // Programmer error → synchronous throw at the call site, not a rejection
    // that surfaces far away at the first await.
    throw new TypeError(`limit must be a positive integer, got ${String(limit)}`)
  }
}

/**
 * Shared engine: pull lazily from the iterator while a slot is free, run
 * `worker`, and report each settlement to `onSettled`. `onSettled` returns
 * false to halt consumption (fail-fast). Completion = iterator exhausted AND
 * no workers in flight.
 */
function runPool(limit, items, worker, { onSettled, onDone }) {
  const iterator = items[Symbol.iterator]()
  let index = 0
  let active = 0
  let exhausted = false
  let halted = false

  function launch() {
    while (!halted && !exhausted && active < limit) {
      const next = iterator.next() // lazy: exactly one pull per free slot
      if (next.done) {
        exhausted = true
        break
      }
      const i = index++
      active++
      // Promise.resolve unifies plain values and promises; the try/catch
      // routes synchronous throws down the same rejection path.
      let result
      try {
        result = Promise.resolve(worker(next.value, i))
      } catch (error) {
        result = Promise.reject(error)
      }
      result.then(
        (value) => settle(i, { status: 'fulfilled', value }),
        (reason) => settle(i, { status: 'rejected', reason }),
      )
    }
    if (exhausted && active === 0 && !halted) onDone()
  }

  function settle(i, outcome) {
    if (halted) return // late settlement after fail-fast: ignore (but handled)
    active--
    if (onSettled(i, outcome) === false) {
      halted = true // no NEW workers after a failure
      return
    }
    launch() // refill the freed slot immediately — per-slot, never in waves
  }

  launch()
}

/**
 * Run `worker` over `items` with at most `limit` in flight; results in input
 * order; lazy consumption; fail-fast on first rejection or sync throw.
 */
export function asyncPool(limit, items, worker) {
  assertValidLimit(limit)
  const results = []
  return new Promise((resolve, reject) => {
    runPool(limit, items, worker, {
      onSettled(i, outcome) {
        if (outcome.status === 'rejected') {
          reject(outcome.reason)
          return false
        }
        results[i] = outcome.value
        return true
      },
      onDone: () => resolve(results),
    })
  })
}

/**
 * Same bounded, lazy, ordered behavior, but never rejects: allSettled-style
 * records in input order, and failures do not stop consumption.
 */
export function asyncPoolSettled(limit, items, worker) {
  assertValidLimit(limit)
  const outcomes = []
  return new Promise((resolve) => {
    runPool(limit, items, worker, {
      onSettled(i, outcome) {
        outcomes[i] = outcome
        return true
      },
      onDone: () => resolve(outcomes),
    })
  })
}
