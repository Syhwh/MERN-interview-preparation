const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)

const isOwnEnumerable = (obj, key) =>
  hasOwn(obj, key) && Object.prototype.propertyIsEnumerable.call(obj, key)

/**
 * Copies one entry onto a fresh result object.
 *
 * `target[key] = value` would invoke a setter inherited from `Object.prototype`; the
 * `__proto__` accessor is exactly that, so a source object carrying an own `__proto__`
 * key (trivially produced by `JSON.parse`) would repoint the result's prototype instead
 * of adding a property. `defineProperty` always creates an own data property, so
 * attacker-controlled keys stay inert data.
 */
const define = (target, key, value) => {
  Object.defineProperty(target, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  })
}

/**
 * A new object with only the own enumerable entries whose key is in `keys`.
 * Missing keys skipped.
 */
export function pick(obj, keys) {
  const result = {}
  for (const key of keys) {
    if (isOwnEnumerable(obj, key)) define(result, key, obj[key])
  }
  return result
}

/**
 * A new object with every own enumerable entry except those whose key is in `keys`.
 */
export function omit(obj, keys) {
  const drop = new Set(keys)
  const result = {}
  for (const key of Object.keys(obj)) {
    if (!drop.has(key)) define(result, key, obj[key])
  }
  return result
}

/**
 * A new object combining all inputs left-to-right; later wins. Nullish args ignored.
 *
 * Deliberately not `Object.assign`: that copies symbol keys (which the other helpers
 * drop) and routes through `[[Set]]`, which the `__proto__` accessor hijacks.
 */
export function shallowMerge(...objs) {
  const result = {}
  for (const obj of objs) {
    if (obj == null) continue
    for (const key of Object.keys(obj)) define(result, key, obj[key])
  }
  return result
}

/**
 * Reads a dotted `path` across own properties only. Any segment that is missing, not an
 * own property, or nullish → `fallback`. A leaf holding `null` is a real value and is
 * returned as-is; only `undefined` collapses to the fallback.
 */
export function getPath(obj, path, fallback = undefined) {
  const segments = path.split('.')
  let current = obj
  for (const segment of segments) {
    // Own-property check, not bare bracket access: `getPath({}, 'toString')` must not
    // reach `Object.prototype`, and `'__proto__.constructor'` must not climb out of the
    // input. Enumerability is not required, so `items.length` still reads.
    if (current == null || !hasOwn(Object(current), segment)) return fallback
    current = current[segment]
  }
  return current === undefined ? fallback : current
}

/**
 * A new object with the same own enumerable keys, each value replaced by `fn(value, key)`.
 */
export function mapValues(obj, fn) {
  const result = {}
  for (const [key, value] of Object.entries(obj)) {
    define(result, key, fn(value, key))
  }
  return result
}
