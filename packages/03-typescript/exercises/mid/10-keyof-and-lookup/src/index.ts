/**
 * Read a property by key, with the return type looked up from the object type.
 */
export function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  throw new Error('Not implemented')
}

/**
 * Extract one property from every element of an array.
 */
export function pluck<T, K extends keyof T>(arr: readonly T[], key: K): T[K][] {
  throw new Error('Not implemented')
}

/**
 * Type guard: does `obj` have `key` as an own property? Narrows `key` to `keyof T`,
 * so the object can then be indexed with it safely.
 */
export function hasKey<T>(obj: T, key: PropertyKey): key is keyof T {
  throw new Error('Not implemented')
}
