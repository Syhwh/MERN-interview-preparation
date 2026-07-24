/**
 * A little counter object `{ n, tick }` whose `tick` keeps working even when it is pulled
 * off the object and called on its own (e.g. passed as a callback).
 *
 * The trick: `tick` closes over the local `timer` variable instead of relying on `this`.
 * A method written as `this.n += 1` breaks the moment it is detached (`const { tick } =
 * makeTimer(); tick()` has `this === undefined`). By capturing `timer` in the closure, the
 * function always reaches the same object regardless of how it is called — and `timer.n`
 * stays readable and in sync.
 */
export function makeTimer() {
  const timer = {
    n: 0,
    tick() {
      timer.n += 1
      return timer.n
    },
  }
  return timer
}

/**
 * Binds each named method of `obj` to `obj` itself, in place, so the methods can be
 * detached (`const { m } = obj`) or passed as callbacks without losing `this`.
 *
 * For each name: read the current value, throw a `TypeError` if it is not a function, then
 * overwrite `obj[name]` with a `this`-bound copy. Because binding happens on `obj` itself,
 * the same object reference is returned — no copy is made.
 */
export function bindAll(obj, methodNames) {
  for (const name of methodNames) {
    const value = obj[name]
    if (typeof value !== 'function') {
      throw new TypeError(`bindAll: "${name}" is not a function`)
    }
    obj[name] = value.bind(obj)
  }
  return obj
}
