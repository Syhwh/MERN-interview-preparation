/**
 * Error thrown when an operation exceeds its time budget.
 */
export class TimeoutError extends Error {
  constructor(message = 'Operation timed out') {
    super(message)
    this.name = 'TimeoutError'
  }
}

/**
 * Race a promise (or a lazy promise-producing function) against a timeout.
 * See README.md for the full contract.
 */
export function withTimeout(promiseOrFn, ms, message) {
  const underlying = Promise.resolve(
    typeof promiseOrFn === 'function' ? promiseOrFn() : promiseOrFn,
  )

  let timer
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new TimeoutError(message ?? `Operation timed out after ${ms}ms`))
    }, ms)
  })

  // `finally` runs on either outcome, so the timer never leaks — including the
  // case where the underlying promise wins the race.
  return Promise.race([underlying, timeout]).finally(() => clearTimeout(timer))
}
