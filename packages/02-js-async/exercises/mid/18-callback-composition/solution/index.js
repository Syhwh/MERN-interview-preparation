/**
 * Callback composition — sync function composition and the next()-chain that
 * powers linear steps and the onion middleware model. See README.md for the
 * full contract.
 */

// Shared eager validator: a mis-built stack (or a bad compose list) is a
// programming error and should fail synchronously at build time, not on the
// first run. Used by compose / runSteps / applyMiddleware alike.
function assertFunctionArray(fns, label) {
  if (!Array.isArray(fns)) {
    throw new TypeError(`${label}: expected an array of functions`)
  }
  for (const fn of fns) {
    if (typeof fn !== 'function') {
      throw new TypeError(`${label}: every element must be a function`)
    }
  }
}

/**
 * Compose synchronous unary functions RIGHT-TO-LEFT:
 * compose([f, g, h])(x) === f(g(h(x))). Empty array yields the identity.
 */
export function compose(fns) {
  assertFunctionArray(fns, 'compose')
  // Defensive copy: mutating the input array after compose returns must not
  // change the composed function's behavior.
  const stack = fns.slice()
  return function composed(value) {
    // Fold right-to-left: the LAST function sees the input first.
    let result = value
    for (let i = stack.length - 1; i >= 0; i--) {
      result = stack[i](result)
    }
    return result
  }
}

/**
 * Run `(ctx, next) => void` steps in order, threading the same `ctx` through
 * all of them. A step continues the chain by calling `next()`; a step that
 * returns without calling `next()` HALTS the chain — later steps never run.
 * Returns the (same) `ctx`.
 */
export function runSteps(steps, ctx) {
  assertFunctionArray(steps, 'runSteps')
  // dispatch(i) runs step i and hands it a next() that runs step i+1. Because
  // next() is the ONLY path forward, a step that skips it stops the descent.
  function dispatch(i) {
    if (i >= steps.length) return
    steps[i](ctx, () => dispatch(i + 1))
  }
  dispatch(0)
  return ctx
}

/**
 * Build a reusable runner from onion-model middleware. Each middleware is
 * `(ctx, next) => void` and may run code BEFORE and AFTER its `next()` call.
 * The returned `run(ctx)` threads `ctx` through the chain and returns it:
 * before-next code runs outside-in (mw1 → mw2 → …), after-next code runs
 * inside-out (… → mw2 → mw1). A middleware that skips `next()` short-circuits
 * the descent; upstream after-next code still runs.
 */
export function applyMiddleware(middlewares) {
  assertFunctionArray(middlewares, 'applyMiddleware')
  // Defensive copy so a later push/splice on the input can't mutate this runner.
  const stack = middlewares.slice()
  return function run(ctx) {
    function dispatch(i) {
      if (i >= stack.length) return
      // The recursive dispatch is the middleware's next(): everything the
      // middleware writes before calling it runs on the way in, everything
      // after runs as the stack unwinds — that unwinding IS the onion.
      stack[i](ctx, () => dispatch(i + 1))
    }
    dispatch(0)
    return ctx
  }
}

/**
 * Wrap `fn` so it runs at most once. The first call invokes `fn` (forwarding
 * all arguments) and returns its result; every later call throws. A taste of
 * senior/07's double-next guard: the "already called" violation is an `Error`,
 * while a non-function `fn` is a `TypeError` (a programmer-input error).
 */
export function once(fn) {
  if (typeof fn !== 'function') {
    throw new TypeError('once: fn must be a function')
  }
  let called = false
  return function onced(...args) {
    if (called) {
      throw new Error('once: wrapped function already called')
    }
    called = true
    return fn(...args)
  }
}
