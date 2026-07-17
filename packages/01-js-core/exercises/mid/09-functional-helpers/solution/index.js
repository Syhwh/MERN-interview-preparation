/**
 * Compose functions left → right. Empty → identity (returns its single argument).
 */
export function pipe(...fns) {
  return function (...args) {
    if (fns.length === 0) return args[0]
    // First function sees all arguments; the rest thread a single value.
    return fns.reduce((acc, fn, i) => (i === 0 ? fn(...args) : fn(acc)), undefined)
  }
}

/**
 * Compose functions right → left. Empty → identity (returns its single argument).
 */
export function compose(...fns) {
  return pipe(...[...fns].reverse())
}

/**
 * Single-argument memoizer backed by a Map. `fn` runs at most once per distinct key.
 */
export function memoizeSimple(fn) {
  const cache = new Map()
  return function (arg) {
    if (cache.has(arg)) return cache.get(arg)
    const result = fn(arg)
    cache.set(arg, result)
    return result
  }
}

/**
 * Returns a predicate that is the boolean negation of `pred`.
 */
export function negate(pred) {
  return (...args) => !pred(...args)
}

/**
 * Runs `fn(value)` for its side effect and returns `value` unchanged.
 */
export function tap(fn) {
  return (value) => {
    fn(value)
    return value
  }
}
