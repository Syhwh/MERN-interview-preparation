/**
 * A comparator function type: given two `T`s, return a negative number if the
 * first sorts before the second, positive if after, and `0` if equal — the
 * contract `Array.prototype.sort` expects.
 */
export type Comparator<T> = (a: T, b: T) => number

/**
 * A `map`-like transform. `A` is the input element type and `B` the output
 * element type; both are inferred from the arguments at the call site, so
 * `transform([1, 2], (n) => n > 1)` produces a `boolean[]` with no annotations.
 */
export function transform<A, B>(arr: readonly A[], fn: (a: A) => B): B[] {
  const out: B[] = []
  for (const item of arr) {
    out.push(fn(item))
  }
  return out
}

/**
 * Sort a copy of `arr` with the given comparator. Returns a NEW array; the input
 * is left untouched (`Array.prototype.sort` mutates, so we copy first).
 */
export function sortWith<T>(arr: readonly T[], cmp: Comparator<T>): T[] {
  return [...arr].sort(cmp)
}

/**
 * Smallest and largest of a non-empty list, as a fixed-length tuple
 * `[min, max]`. The tuple type (not `number[]`) tells callers exactly two
 * numbers come back, so `const [lo, hi] = minMax(xs)` is fully typed.
 */
export function minMax(nums: readonly number[]): [number, number] {
  if (nums.length === 0) {
    throw new RangeError('minMax: empty array has no minimum or maximum')
  }
  return [Math.min(...nums), Math.max(...nums)]
}
