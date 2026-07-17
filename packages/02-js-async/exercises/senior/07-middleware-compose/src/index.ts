// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Compose an array of onion-model middleware into a single handler
 * (koa-compose from scratch).
 *
 * See README.md for the full contract.
 */

export type Middleware<Ctx> = (ctx: Ctx, next: () => Promise<unknown>) => unknown

/**
 * @throws {TypeError} Synchronously, if `middlewares` is not an array of functions.
 */
export function compose<Ctx>(
  middlewares: Array<Middleware<Ctx>>,
): (ctx: Ctx, finalNext?: Middleware<Ctx>) => Promise<unknown> {
  void middlewares
  throw new Error('Not implemented')
}
