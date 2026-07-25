/**
 * A comparator function type.
 *
 * TODO: type this as a function alias `(a: T, b: T) => number` — two `T`s in, a
 * number out (negative = a before b, positive = a after b, 0 = equal), the
 * shape `Array.prototype.sort` expects. (The `unknown` return below is a
 * placeholder so the stub compiles; fix it.)
 */
export type Comparator<T> = (a: T, b: T) => unknown // TODO

/**
 * A `map`-like transform: apply `fn` to every element and collect the results.
 *
 * TODO: build and return a new `B[]` by calling `fn` on each element of `arr`.
 * The generics `A` (input element) and `B` (output element) are inferred at the
 * call site — you don't annotate them when calling.
 */
export function transform<A, B>(arr: readonly A[], fn: (a: A) => B): B[] {
  throw new Error('Not implemented')
}

/**
 * Sort a COPY of `arr` with `cmp`, leaving the input untouched.
 *
 * TODO: `Array.prototype.sort` mutates in place, so copy first (`[...arr]`) and
 * sort the copy. Return the new array.
 */
export function sortWith<T>(arr: readonly T[], cmp: Comparator<T>): T[] {
  throw new Error('Not implemented')
}

/**
 * Smallest and largest of a non-empty list, as a `[min, max]` tuple.
 *
 * TODO: change the return type to the tuple `[number, number]` (not `number[]`)
 * so callers know exactly two numbers come back. Throw a `RangeError` on an
 * empty array; otherwise return `[Math.min(...nums), Math.max(...nums)]`.
 */
export function minMax(nums: readonly number[]): number[] {
  throw new Error('Not implemented')
}
