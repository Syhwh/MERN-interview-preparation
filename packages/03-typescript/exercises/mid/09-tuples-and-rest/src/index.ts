/**
 * The first element type of a non-empty tuple.
 * TODO: infer the head element from a tuple type; `never` for an empty tuple.
 */
export type Head<T extends readonly unknown[]> = never // TODO

/**
 * Everything after the first element of a tuple, as a tuple.
 * TODO: infer the rest of a tuple type; `[]` for an empty tuple.
 */
export type Tail<T extends readonly unknown[]> = never // TODO

/**
 * Pair up two arrays element-by-element, stopping at the shorter length.
 */
export function zip<A, B>(a: readonly A[], b: readonly B[]): [A, B][] {
  throw new Error('Not implemented')
}

/**
 * Sum any number of arguments passed via a rest parameter.
 */
export function sum(...nums: number[]): number {
  throw new Error('Not implemented')
}

/**
 * Return the first element of an array, or `undefined` when it is empty.
 */
export function head<T>(arr: readonly T[]): T | undefined {
  throw new Error('Not implemented')
}

/**
 * Return a new array containing everything after the first element.
 */
export function tail<T>(arr: readonly T[]): T[] {
  throw new Error('Not implemented')
}
