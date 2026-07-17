// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Compose an array of onion-model middleware into a single handler
 * (koa-compose from scratch).
 *
 * See README.md for the full contract.
 *
 * @template Ctx
 * @param {Array<(ctx: Ctx, next: () => Promise<unknown>) => unknown>} middlewares
 * @returns {(ctx: Ctx, finalNext?: (ctx: Ctx, next: () => Promise<unknown>) => unknown) => Promise<unknown>}
 * @throws {TypeError} Synchronously, if `middlewares` is not an array of functions.
 */
export function compose(middlewares) {
  throw new Error('Not implemented')
}
