/**
 * Objects and functions are valid weak-collection keys; primitives are not.
 * @param {unknown} value
 * @returns {boolean}
 */
function isObjectKey(value) {
  return (typeof value === 'object' && value !== null) || typeof value === 'function'
}

/**
 * @param {unknown} value
 */
function assertObjectKey(value) {
  if (!isObjectKey(value)) {
    throw new TypeError('key must be an object (weak collections cannot key primitives)')
  }
}

/**
 * A private per-object data store backed by a WeakMap.
 * @returns {{
 *   set(obj: object, data: unknown): void,
 *   get(obj: object): unknown,
 *   has(obj: object): boolean,
 * }}
 */
export function createPrivateStore() {
  const store = new WeakMap()
  return {
    set(obj, data) {
      assertObjectKey(obj)
      store.set(obj, data)
    },
    get(obj) {
      assertObjectKey(obj)
      return store.get(obj)
    },
    has(obj) {
      assertObjectKey(obj)
      return store.has(obj)
    },
  }
}

/**
 * Memoize a single-object-argument function, caching results per object identity.
 * @template T
 * @param {(obj: object) => T} fn
 * @returns {(obj: object) => T}
 */
export function memoizeByObject(fn) {
  const cache = new WeakMap()
  return function (obj) {
    assertObjectKey(obj)
    // `has`, not truthiness — a cached undefined/0/false is still a hit.
    if (cache.has(obj)) return cache.get(obj)
    const value = fn(obj)
    cache.set(obj, value)
    return value
  }
}

/**
 * A visited-object tracker backed by a WeakSet.
 * @returns {{
 *   markVisited(obj: object): void,
 *   wasVisited(obj: object): boolean,
 * }}
 */
export function createVisitedTracker() {
  const visited = new WeakSet()
  return {
    markVisited(obj) {
      assertObjectKey(obj)
      visited.add(obj)
    },
    wasVisited(obj) {
      assertObjectKey(obj)
      return visited.has(obj)
    },
  }
}
