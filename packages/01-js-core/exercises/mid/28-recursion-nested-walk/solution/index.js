/**
 * Recursive nested-object walks. See SOLUTION.md for the reasoning.
 * Inputs are assumed acyclic. Paths are dot-joined keys/indices, e.g. 'a.b.0.c'.
 */

/** A normal object literal — prototype Object.prototype or null. */
function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

/** Arrays and plain objects are containers we recurse into; everything else is a leaf. */
function isContainer(value) {
  return Array.isArray(value) || isPlainObject(value)
}

/** Extend the accumulated path by one segment (dot only when there's a prefix). */
function join(prefix, key) {
  return prefix ? `${prefix}.${key}` : key
}

/**
 * Every leaf as a [path, value] pair, in depth-first document order.
 *
 * @param {object} obj
 * @returns {Array<[string, unknown]>}
 */
export function deepEntries(obj) {
  const out = []
  const walk = (node, prefix) => {
    // Object.entries handles arrays (index keys) and objects uniformly.
    for (const [key, value] of Object.entries(node)) {
      const path = join(prefix, key)
      if (isContainer(value)) walk(value, path)
      else out.push([path, value])
    }
  }
  walk(obj, '')
  return out
}

/**
 * A new structure of the same shape with every leaf replaced by fn(leaf, path).
 * Branches array-vs-object so the rebuilt shape matches; never assigns into the input.
 *
 * @param {object} obj
 * @param {(leaf: unknown, path: string) => unknown} fn
 * @returns {unknown}
 */
export function deepMap(obj, fn) {
  const rebuild = (node, prefix) => {
    if (Array.isArray(node)) {
      return node.map((value, i) => {
        const path = join(prefix, i)
        return isContainer(value) ? rebuild(value, path) : fn(value, path)
      })
    }
    const result = {}
    for (const [key, value] of Object.entries(node)) {
      const path = join(prefix, key)
      result[key] = isContainer(value) ? rebuild(value, path) : fn(value, path)
    }
    return result
  }
  return rebuild(obj, '')
}

/**
 * The first path (DFS order) whose leaf satisfies predicate. Returns up the stack the
 * instant a match is found, so the whole tree is not enumerated.
 *
 * @param {object} obj
 * @param {(leaf: unknown) => boolean} predicate
 * @returns {string | null}
 */
export function findPath(obj, predicate) {
  const search = (node, prefix) => {
    for (const [key, value] of Object.entries(node)) {
      const path = join(prefix, key)
      if (isContainer(value)) {
        const found = search(value, path)
        if (found !== null) return found // short-circuit
      } else if (predicate(value)) {
        return path
      }
    }
    return null
  }
  return search(obj, '')
}

/**
 * A flat object mapping each leaf's dotted path to its value.
 *
 * @param {object} obj
 * @returns {Record<string, unknown>}
 */
export function flatten(obj) {
  const out = {}
  const walk = (node, prefix) => {
    for (const [key, value] of Object.entries(node)) {
      const path = join(prefix, key)
      if (isContainer(value)) walk(value, path)
      else out[path] = value
    }
  }
  walk(obj, '')
  return out
}
