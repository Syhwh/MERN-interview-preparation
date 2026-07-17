/**
 * Retry `fn` up to `attempts` times with a FIXED delay between tries.
 * See README.md for the full contract.
 */
export function retry(fn, options = {}) {
  const { attempts = 3, delayMs = 100 } = options
  if (!Number.isInteger(attempts) || attempts < 1) {
    throw new RangeError('attempts must be a positive integer')
  }

  return new Promise((resolve, reject) => {
    let attempt = 0

    const run = () => {
      attempt++
      // Wrapping in Promise.resolve().then makes a synchronous throw a rejection,
      // so both failure modes flow through the same catch handler.
      Promise.resolve()
        .then(() => fn(attempt))
        .then(resolve, (err) => {
          if (attempt >= attempts) {
            reject(err) // exhausted — surface the last error, no trailing delay
            return
          }
          setTimeout(run, delayMs)
        })
    }

    run()
  })
}
