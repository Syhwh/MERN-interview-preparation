// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Callback composition — sync function composition and the next()-chain that
 * powers linear steps and the onion middleware model.
 * See README.md for the full contract.
 */

/**
 * Compose synchronous unary functions RIGHT-TO-LEFT:
 * `compose([f, g, h])(x)` === `f(g(h(x)))`. An empty array yields the identity
 * function. Throws a `TypeError` synchronously if `fns` is not an array of
 * functions.
 *
 * @template T
 * @param {Array<(value: T) => T>} fns
 * @returns {(value: T) => T}
 * @throws {TypeError} Synchronously, if `fns` is not an array of functions.
 */
export function compose(fns) {
  throw new Error('Not implemented')
}

/**
 * Run `(ctx, next) => void` steps in order, threading the same `ctx` through
 * all of them. A step continues the chain by calling `next()`; a step that
 * returns without calling `next()` HALTS the chain — later steps never run.
 * Returns the (same) `ctx`. Throws a `TypeError` synchronously if `steps` is
 * not an array of functions.
 *
 * @template Ctx
 * @param {Array<(ctx: Ctx, next: () => void) => void>} steps
 * @param {Ctx} ctx
 * @returns {Ctx}
 * @throws {TypeError} Synchronously, if `steps` is not an array of functions.
 */
export function runSteps(steps, ctx) {
  throw new Error('Not implemented')
}

/**
 * Build a reusable runner from onion-model middleware. Each middleware is
 * `(ctx, next) => void` and may run code BEFORE and AFTER its `next()` call.
 * The returned `run(ctx)` threads `ctx` through the chain and returns it:
 * before-next code runs outside-in, after-next code runs inside-out. A
 * middleware that skips `next()` short-circuits the descent; upstream
 * after-next code still runs. Throws a `TypeError` synchronously if
 * `middlewares` is not an array of functions.
 *
 * @template Ctx
 * @param {Array<(ctx: Ctx, next: () => void) => void>} middlewares
 * @returns {(ctx: Ctx) => Ctx}
 * @throws {TypeError} Synchronously, if `middlewares` is not an array of functions.
 */
export function applyMiddleware(middlewares) {
  throw new Error('Not implemented')
}

/**
 * Wrap `fn` so it runs at most once. The first call invokes `fn` (forwarding
 * all arguments) and returns its result; every later call throws an `Error`.
 * A non-function `fn` is a `TypeError`.
 *
 * @template {unknown[]} A
 * @template R
 * @param {(...args: A) => R} fn
 * @returns {(...args: A) => R}
 * @throws {TypeError} If `fn` is not a function.
 */
export function once(fn) {
  throw new Error('Not implemented')
}
