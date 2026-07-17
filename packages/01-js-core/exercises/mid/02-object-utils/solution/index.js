const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)

/**
 * A new object with only the own entries whose key is in `keys`. Missing keys skipped.
 */
export function pick(obj, keys) {
  const result = {}
  for (const key of keys) {
    if (hasOwn(obj, key)) result[key] = obj[key]
  }
  return result
}

/**
 * A new object with every own entry except those whose key is in `keys`.
 */
export function omit(obj, keys) {
  const drop = new Set(keys)
  const result = {}
  for (const key of Object.keys(obj)) {
    if (!drop.has(key)) result[key] = obj[key]
  }
  return result
}

/**
 * A new object combining all inputs left-to-right; later wins. Nullish args ignored.
 */
export function shallowMerge(...objs) {
  return Object.assign({}, ...objs.filter((o) => o != null))
}

/**
 * Reads a dotted `path`. Any missing or nullish segment → `fallback`.
 */
export function getPath(obj, path, fallback = undefined) {
  const segments = path.split('.')
  let current = obj
  for (const segment of segments) {
    if (current == null) return fallback
    current = current[segment]
  }
  return current === undefined ? fallback : current
}

/**
 * A new object with the same keys, each value replaced by `fn(value, key)`.
 */
export function mapValues(obj, fn) {
  const result = {}
  for (const [key, value] of Object.entries(obj)) {
    result[key] = fn(value, key)
  }
  return result
}
