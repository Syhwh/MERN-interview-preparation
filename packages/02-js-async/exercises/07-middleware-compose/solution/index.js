/**
 * Compose an array of onion-model middleware into a single handler
 * (koa-compose from scratch). See README.md for the full contract.
 */
export function compose(middlewares) {
  // Eager validation: a mis-built stack is a programming error and should fail
  // at build time (synchronously), not on the first request.
  if (!Array.isArray(middlewares)) {
    throw new TypeError('middlewares must be an array')
  }
  for (const middleware of middlewares) {
    if (typeof middleware !== 'function') {
      throw new TypeError('middlewares must be composed of functions')
    }
  }
  // Defensive copy: mutating the input array later must not change this handler.
  const stack = middlewares.slice()

  return function composed(ctx, finalNext) {
    // Per-INVOCATION guard state. Declaring it here (not in compose's scope) is
    // what makes the composed function reentrant: concurrent runs each get
    // their own lastCalled and cannot trip each other's double-next check.
    let lastCalled = -1

    function dispatch(i) {
      if (i <= lastCalled) {
        return Promise.reject(new Error('next() called multiple times'))
      }
      lastCalled = i
      // finalNext is simply "the middleware at index n" — no special casing.
      const fn = i === stack.length ? finalNext : stack[i]
      if (fn === undefined) return Promise.resolve()
      try {
        // Promise.resolve normalizes plain-value returns; the try/catch
        // normalizes synchronous throws. Either way the caller of next()
        // always holds a promise.
        return Promise.resolve(fn(ctx, () => dispatch(i + 1)))
      } catch (err) {
        return Promise.reject(err)
      }
    }

    return dispatch(0)
  }
}
