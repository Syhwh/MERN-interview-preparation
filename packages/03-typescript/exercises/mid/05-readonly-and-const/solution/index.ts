/**
 * Sum a read-only list of numbers. `readonly number[]` accepts a mutable array too,
 * while promising the caller (and enforcing on us) that we won't change it.
 */
export function sum(nums: readonly number[]): number {
  return nums.reduce((total, n) => total + n, 0)
}

/**
 * Return `x` frozen. `Object.freeze` already returns `Readonly<T>`, so no cast is
 * needed: property writes fail to compile, and freezing makes them throw (in strict
 * mode) or no-op at runtime as well.
 */
export function asReadonly<T>(x: T): Readonly<T> {
  return Object.freeze(x)
}

/**
 * Capture the arguments as a fixed-length, read-only tuple. The `const` type parameter
 * modifier tells the compiler to infer the narrowest (literal, readonly) type for the
 * arguments — the same effect as a `... as const` at the call site, but from inside.
 */
export function asTuple<const T extends readonly unknown[]>(...elements: T): T {
  return elements
}
