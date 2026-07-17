// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Run `worker` over `items` with at most `limit` workers in flight, resolving
 * with results in INPUT order. Consumes `items` lazily (one pull per free
 * slot) and fails fast on the first rejection or synchronous throw.
 * See README.md for the full contract.
 */

export type SettledResult<R> =
  | { status: 'fulfilled'; value: R }
  | { status: 'rejected'; reason: unknown }

/**
 * @param limit Max workers in flight; positive integer or synchronous TypeError.
 * @param items Any sync iterable; pulled lazily, never materialized.
 * @returns results in input order.
 */
export function asyncPool<T, R>(
  limit: number,
  items: Iterable<T>,
  worker: (item: T, index: number) => R | Promise<R>,
): Promise<R[]> {
  void limit
  void items
  void worker
  throw new Error('Not implemented')
}

/**
 * Same bounded, lazy, ordered behavior as `asyncPool`, but never rejects:
 * resolves with allSettled-style records and keeps consuming after failures.
 */
export function asyncPoolSettled<T, R>(
  limit: number,
  items: Iterable<T>,
  worker: (item: T, index: number) => R | Promise<R>,
): Promise<SettledResult<R>[]> {
  void limit
  void items
  void worker
  throw new Error('Not implemented')
}
