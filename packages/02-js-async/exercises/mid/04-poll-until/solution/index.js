/**
 * Error thrown when polling exceeds its time budget.
 */
export class TimeoutError extends Error {
  constructor(message = 'pollUntil timed out') {
    super(message)
    this.name = 'TimeoutError'
  }
}

/**
 * Poll `fn` every `intervalMs` until it returns truthy, or time out.
 * See README.md for the full contract.
 */
export function pollUntil(fn, options = {}) {
  const { intervalMs = 50, timeoutMs = 1000 } = options

  return new Promise((resolve, reject) => {
    let intervalTimer
    let settled = false

    // A single overall deadline governs the timeout, independent of poll cadence.
    const deadline = setTimeout(() => {
      settled = true
      clearTimeout(intervalTimer)
      reject(new TimeoutError(`pollUntil timed out after ${timeoutMs}ms`))
    }, timeoutMs)

    const finish = (settle, arg) => {
      if (settled) return
      settled = true
      clearTimeout(deadline)
      clearTimeout(intervalTimer)
      settle(arg)
    }

    const attempt = async () => {
      let value
      try {
        value = await fn()
      } catch (err) {
        finish(reject, err)
        return
      }
      if (settled) return // deadline fired while fn() was pending
      if (value) {
        finish(resolve, value)
        return
      }
      intervalTimer = setTimeout(attempt, intervalMs)
    }

    attempt()
  })
}
