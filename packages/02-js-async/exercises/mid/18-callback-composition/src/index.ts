// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Callback composition — sync function composition and the next()-chain that
 * powers linear steps and the onion middleware model.
 * See README.md for the full contract.
 */

/** A step / middleware in a next()-chain: run work, call `next()` to continue. */
export type Step<Ctx> = (ctx: Ctx, next: () => void) => void

/**
 * Compose synchronous unary functions RIGHT-TO-LEFT:
 * `compose([f, g, h])(x)` === `f(g(h(x)))`. An empty array yields the identity
 * function. Throws a `TypeError` synchronously if `fns` is not an array of
 * functions.
 */
export function compose<T>(fns: Array<(value: T) => T>): (value: T) => T {
  void fns
  throw new Error('Not implemented')
}

/**
 * Run `(ctx, next) => void` steps in order, threading the same `ctx` through
 * all of them. A step continues the chain by calling `next()`; a step that
 * returns without calling `next()` HALTS the chain — later steps never run.
 * Returns the (same) `ctx`. Throws a `TypeError` synchronously if `steps` is
 * not an array of functions.
 */
export function runSteps<Ctx>(steps: Array<Step<Ctx>>, ctx: Ctx): Ctx {
  void steps
  void ctx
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
 */
export function applyMiddleware<Ctx>(
  middlewares: Array<Step<Ctx>>,
): (ctx: Ctx) => Ctx {
  void middlewares
  throw new Error('Not implemented')
}

/**
 * Wrap `fn` so it runs at most once. The first call invokes `fn` (forwarding
 * all arguments) and returns its result; every later call throws an `Error`.
 * A non-function `fn` is a `TypeError`.
 */
export function once<A extends unknown[], R>(
  fn: (...args: A) => R,
): (...args: A) => R {
  void fn
  throw new Error('Not implemented')
}
