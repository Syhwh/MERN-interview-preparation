// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A lazy, chainable view over any iterable. Stages (`map`, `filter`, `take`,
 * `drop`, `flatMap`) execute nothing until a consumer (`toArray`, `reduce`,
 * `first`, `for...of`, spread) pulls elements through the chain.
 */

export interface Sequence<T> extends Iterable<T> {
  map<U>(fn: (value: T) => U): Sequence<U>
  filter(fn: (value: T) => boolean): Sequence<T>
  take(n: number): Sequence<T>
  drop(n: number): Sequence<T>
  flatMap<U>(fn: (value: T) => Iterable<U>): Sequence<U>
  toArray(): T[]
  reduce<U>(fn: (acc: U, value: T) => U, init: U): U
  reduce(fn: (acc: T, value: T) => T): T
  first(): T | undefined
}

/**
 * Numbers from `start` (inclusive) to `end` (exclusive), stepping by `step`.
 * Infinite when `end` is omitted (in the direction of `step`). Re-iterable.
 *
 * @throws {RangeError} Eagerly, if `step` is zero or not finite.
 */
export function range(start: number, end?: number, step = 1): Iterable<number> {
  void start
  void end
  void step
  throw new Error('Not implemented')
}

/**
 * Wrap any iterable in a lazy, chainable sequence. See README.md for the
 * full contract (laziness, re-iterability, early-termination cleanup).
 */
export function seq<T>(iterable: Iterable<T>): Sequence<T> {
  void iterable
  throw new Error('Not implemented')
}
