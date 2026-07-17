/**
 * Convert a Node-style error-first callback function into a promise-returning one.
 * See README.md for the full contract.
 */
export function promisify(fn) {
  if (typeof fn !== 'function') {
    throw new TypeError('promisify expects a function')
  }
  return function (...args) {
    return new Promise((resolve, reject) => {
      // Preserve `this` and append the error-first callback as the last arg.
      fn.call(this, ...args, (err, result) => {
        if (err) reject(err)
        else resolve(result)
      })
    })
  }
}

/**
 * Return a new object exposing a promisified `<name>Async` twin for every own
 * function property of `obj`. See README.md for the full contract.
 */
export function promisifyAll(obj) {
  if (obj == null || typeof obj !== 'object') {
    throw new TypeError('promisifyAll expects an object')
  }
  const result = Object.create(Object.getPrototypeOf(obj))
  for (const key of Object.keys(obj)) {
    const value = obj[key]
    result[key] = value
    if (typeof value === 'function') {
      // `<name>Async` is a plain promisified twin; `this` resolves at call time,
      // so calling it on `result` keeps sibling state (this.base, ...) reachable.
      result[`${key}Async`] = promisify(value)
    }
  }
  return result
}
