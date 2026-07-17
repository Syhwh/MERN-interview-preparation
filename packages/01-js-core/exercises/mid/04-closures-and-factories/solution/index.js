/**
 * A counter with encapsulated state.
 */
export function createCounter(start = 0, step = 1) {
  let count = start
  return {
    inc: () => (count += step),
    dec: () => (count -= step),
    reset: () => (count = start),
    value: () => count,
  }
}

/**
 * Wrap `fn` so it runs only once; later calls return the cached first result.
 */
export function once(fn) {
  let called = false
  let result
  return function (...args) {
    if (!called) {
      // A `called` flag (not a null check) so an undefined first result is still cached.
      called = true
      result = fn.apply(this, args)
    }
    return result
  }
}

/**
 * A boolean toggle with encapsulated state.
 */
export function createToggle(initial = false) {
  let state = Boolean(initial)
  return {
    toggle: () => (state = !state),
    value: () => state,
    set: (v) => (state = Boolean(v)),
  }
}
