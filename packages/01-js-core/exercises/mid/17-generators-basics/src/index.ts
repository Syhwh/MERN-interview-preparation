// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Generator basics. See README.md for the full contract.
 */

/** Yield start, start+step, ... up to (not including) end. Negative step counts down. */
export function* range(
  start: number,
  end: number,
  step: number = 1,
): Generator<number> {
  void start
  void end
  void step
  throw new Error('Not implemented')
}

/** Yield arrays pairing the i-th element of each iterable; stop at the shortest. */
export function* zip(...iterables: Iterable<unknown>[]): Generator<unknown[]> {
  void iterables
  throw new Error('Not implemented')
}

/** Yield [index, value] pairs, indices counting up from `start`. */
export function* enumerate<T>(
  iterable: Iterable<T>,
  start: number = 0,
): Generator<[number, T]> {
  void iterable
  void start
  throw new Error('Not implemented')
}

/** Yield consecutive arrays of length `size` (last may be shorter). size must be >= 1. */
export function* chunk<T>(
  iterable: Iterable<T>,
  size: number,
): Generator<T[]> {
  void iterable
  void size
  throw new Error('Not implemented')
}
