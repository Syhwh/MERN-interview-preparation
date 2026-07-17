// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A private per-object data store backed by a WeakMap.
 * @returns {{
 *   set(obj: object, data: unknown): void,
 *   get(obj: object): unknown,
 *   has(obj: object): boolean,
 * }}
 */
export function createPrivateStore() {
  throw new Error('Not implemented')
}

/**
 * Memoize a single-object-argument function, caching results per object identity.
 * @template T
 * @param {(obj: object) => T} fn
 * @returns {(obj: object) => T}
 */
export function memoizeByObject(fn) {
  throw new Error('Not implemented')
}

/**
 * A visited-object tracker backed by a WeakSet.
 * @returns {{
 *   markVisited(obj: object): void,
 *   wasVisited(obj: object): boolean,
 * }}
 */
export function createVisitedTracker() {
  throw new Error('Not implemented')
}
