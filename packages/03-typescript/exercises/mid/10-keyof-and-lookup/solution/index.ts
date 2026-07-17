/**
 * Read a property by key. Because `K extends keyof T`, the read `obj[key]` is typed
 * exactly `T[K]` — the value type for that specific key, not a widened union.
 */
export function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key]
}

/**
 * Extract one property from every element. `item[key]` is `T[K]` for each item, so the
 * mapped result is `T[K][]` with no annotation gymnastics.
 */
export function pluck<T, K extends keyof T>(arr: readonly T[], key: K): T[K][] {
  return arr.map((item) => item[key])
}

/**
 * Type guard for own-property presence. `Object(obj)` boxes primitives so the check is
 * safe for any `T`; the `key is keyof T` predicate lets the caller index `obj` with
 * `key` afterwards without a cast.
 */
export function hasKey<T>(obj: T, key: PropertyKey): key is keyof T {
  return Object.hasOwn(Object(obj), key)
}
