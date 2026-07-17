/**
 * Sum a read-only list of numbers. The `readonly` input promises no mutation.
 */
export function sum(nums: readonly number[]): number {
  throw new Error('Not implemented')
}

/**
 * Return `x` as a deeply-frozen, read-only view. The `Readonly<T>` return type makes
 * writes to its properties a compile error; freezing enforces the same at runtime.
 */
export function asReadonly<T>(x: T): Readonly<T> {
  throw new Error('Not implemented')
}

/**
 * Capture the arguments as a fixed-length, read-only tuple, preserving each element's
 * literal type. `asTuple(1, 'a', true)` has type `readonly [1, 'a', true]`.
 */
export function asTuple<const T extends readonly unknown[]>(...elements: T): T {
  throw new Error('Not implemented')
}
