// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A little counter object `{ n, tick }` whose `tick` keeps working even when it is pulled
 * off the object and called on its own (e.g. passed as a callback).
 *
 * @returns {{ n: number, tick: () => number }}
 */
export function makeTimer() {
  // TODO: return an object with a numeric `n` (starting at 0) and a `tick()` that
  // increments the count and returns the new value. Make `tick` work even after it is
  // detached (`const { tick } = makeTimer()`), so it must NOT depend on `this`. Capture
  // the object in a local variable and reach for that instead.
  throw new Error('Not implemented')
}

/**
 * Binds each named method of `obj` to `obj` itself, in place, so the methods can be
 * detached or passed as callbacks without losing `this`. Returns `obj`.
 *
 * @template {Record<string, unknown>} T
 * @param {T} obj
 * @param {string[]} methodNames
 * @returns {T}
 * @throws {TypeError} if a named property is not a function
 */
export function bindAll(obj, methodNames) {
  // TODO: for each name in `methodNames`, read `obj[name]`; if it is not a function throw
  // a TypeError; otherwise replace it with a `this`-bound copy (`fn.bind(obj)`). Bind on
  // `obj` itself (in place) and return the same `obj`.
  throw new Error('Not implemented')
}
