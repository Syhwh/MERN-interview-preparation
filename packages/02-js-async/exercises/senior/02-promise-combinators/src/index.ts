// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Promise combinators implemented from scratch. `new Promise` is allowed as the
 * return vehicle; the native combinators (Promise.all/allSettled/any/race) are not.
 * Every function accepts ANY sync iterable; entries may be promises, thenables,
 * or plain values. See README.md for the full contract.
 */

export type SettledResult =
  | { status: 'fulfilled'; value: unknown }
  | { status: 'rejected'; reason: unknown }

/**
 * Fulfills with all values in INPUT order; rejects with the first rejection
 * reason (fail-fast). Empty iterable → resolves `[]`.
 */
export function all(iterable: Iterable<unknown>): Promise<unknown[]> {
  void iterable
  throw new Error('Not implemented')
}

/**
 * Fulfills with `{status:'fulfilled', value}` / `{status:'rejected', reason}`
 * records in input order. Never rejects. Empty iterable → resolves `[]`.
 */
export function allSettled(iterable: Iterable<unknown>): Promise<SettledResult[]> {
  void iterable
  throw new Error('Not implemented')
}

/**
 * Fulfills with the first fulfillment. If ALL entries reject, rejects with an
 * AggregateError whose `.errors` is in input order.
 */
export function any(iterable: Iterable<unknown>): Promise<unknown> {
  void iterable
  throw new Error('Not implemented')
}

/**
 * Settles exactly like the first entry to settle (value or reason).
 * Empty iterable → forever pending.
 */
export function race(iterable: Iterable<unknown>): Promise<unknown> {
  void iterable
  throw new Error('Not implemented')
}
