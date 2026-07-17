// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A new object with only the own entries whose key is in `keys`. Missing keys skipped.
 *
 * @template {Record<string, unknown>} T
 * @param {T} obj
 * @param {string[]} keys
 * @returns {Partial<T>}
 */
export function pick(obj, keys) {
  throw new Error('Not implemented')
}

/**
 * A new object with every own entry except those whose key is in `keys`.
 *
 * @template {Record<string, unknown>} T
 * @param {T} obj
 * @param {string[]} keys
 * @returns {Partial<T>}
 */
export function omit(obj, keys) {
  throw new Error('Not implemented')
}

/**
 * A new object combining all inputs left-to-right; later wins. Nullish args ignored.
 *
 * @param {...(Record<string, unknown> | null | undefined)} objs
 * @returns {Record<string, unknown>}
 */
export function shallowMerge(...objs) {
  throw new Error('Not implemented')
}

/**
 * Reads a dotted `path`. Any missing or nullish segment → `fallback`.
 *
 * @param {unknown} obj
 * @param {string} path
 * @param {unknown} [fallback]
 * @returns {unknown}
 */
export function getPath(obj, path, fallback = undefined) {
  throw new Error('Not implemented')
}

/**
 * A new object with the same keys, each value replaced by `fn(value, key)`.
 *
 * @template {Record<string, unknown>} T
 * @param {T} obj
 * @param {(value: T[keyof T], key: string) => unknown} fn
 * @returns {Record<string, unknown>}
 */
export function mapValues(obj, fn) {
  throw new Error('Not implemented')
}
