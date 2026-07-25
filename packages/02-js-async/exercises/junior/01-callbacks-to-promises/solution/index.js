/**
 * Resolve after `ms` milliseconds.
 * See README.md for the full contract.
 */
export function wait(ms) {
  // The Promise executor gets a `resolve`; hand it to setTimeout so the promise
  // fulfills (with undefined) once the timer fires.
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

/**
 * Wrap a node-style `fn(cb)` — where `cb` is `(err, result) => ...` — into a
 * function that returns a Promise. See README.md for the full contract.
 */
export function promisify(fn) {
  if (typeof fn !== 'function') {
    throw new TypeError('promisify expects a function')
  }
  return function promisified() {
    // Bridge the callback world into a promise: a truthy err rejects, the
    // result resolves. The executor runs synchronously, so fn is called now.
    return new Promise((resolve, reject) => {
      fn((err, result) => {
        if (err) {
          reject(err)
        } else {
          resolve(result)
        }
      })
    })
  }
}
