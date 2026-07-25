// @unsolved — delete this line to solve this exercise in TypeScript

/** Swap the two elements of a pair. Returns a NEW `[b, a]`; the input is never mutated. */
export function swap<A, B>(pair: readonly [A, B]): [B, A] {
  // TODO: destructure the two elements, then return them in a new array in swapped order.
  throw new Error('Not implemented')
}

/**
 * Merge `overrides` on top of `defaults` into a NEW object. On a key collision the value
 * from `overrides` wins. Neither input is mutated.
 */
export function mergeConfig<
  D extends Record<string, unknown>,
  O extends Record<string, unknown>,
>(defaults: D, overrides: O): D & O {
  // TODO: spread both into a fresh object. Whichever is spread LAST wins collisions.
  throw new Error('Not implemented')
}

/** The first element of `arr`, or `undefined` if `arr` is empty. Input is never mutated. */
export function head<T>(arr: readonly T[]): T | undefined {
  // TODO: destructure the first slot.
  throw new Error('Not implemented')
}

/**
 * A NEW array of every element of `arr` except the first. Empty/single-element input → [].
 * The input is never mutated.
 */
export function rest<T>(arr: readonly T[]): T[] {
  // TODO: use a rest element in the destructuring pattern to collect everything after the
  // first element.
  throw new Error('Not implemented')
}
