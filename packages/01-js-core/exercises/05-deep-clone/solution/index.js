/**
 * Deep-clone `value`: a structurally identical copy sharing no mutable state
 * with the original. See README.md for the full contract.
 *
 * @template T
 * @param {T} value - Any value. Never mutated.
 * @returns {T} An independent deep clone of `value`.
 */
export function deepClone(value) {
  return cloneValue(value, new WeakMap())
}

function cloneValue(value, seen) {
  // Primitives are immutable — pass through. Functions pass through too:
  // closure state cannot be cloned, so sharing the reference is the only
  // honest behavior (documented in the README).
  if (value === null || typeof value !== 'object') return value

  // Cycles and shared references: every source object clones exactly once.
  const existing = seen.get(value)
  if (existing !== undefined) return existing

  if (value instanceof Date) {
    return register(seen, value, new Date(value.getTime()))
  }
  if (value instanceof RegExp) {
    const clone = new RegExp(value.source, value.flags)
    clone.lastIndex = value.lastIndex
    return register(seen, value, clone)
  }
  if (value instanceof ArrayBuffer) {
    return register(seen, value, value.slice(0))
  }
  if (ArrayBuffer.isView(value)) {
    // Fresh memory: copy exactly the bytes this view covers.
    const buffer = value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength)
    const clone = value instanceof DataView ? new DataView(buffer) : new value.constructor(buffer)
    return register(seen, value, clone)
  }
  if (value instanceof Map) {
    const clone = register(seen, value, new Map())
    for (const [k, v] of value) {
      clone.set(cloneValue(k, seen), cloneValue(v, seen))
    }
    return clone
  }
  if (value instanceof Set) {
    const clone = register(seen, value, new Set())
    for (const item of value) {
      clone.add(cloneValue(item, seen))
    }
    return clone
  }
  if (Array.isArray(value)) {
    // new Array(length) starts all-holes; copying only own enumerable keys
    // (Object.keys skips holes) preserves sparseness exactly.
    const clone = register(seen, value, new Array(value.length))
    copyOwnEnumerable(value, clone, seen)
    return clone
  }

  // Plain objects and class instances: same prototype, own enumerable props.
  // Object.create also handles null-prototype objects with zero fuss.
  const clone = register(seen, value, Object.create(Object.getPrototypeOf(value)))
  copyOwnEnumerable(value, clone, seen)
  return clone
}

/**
 * Record the source → clone mapping BEFORE recursing into children, so any
 * path leading back to `source` (a cycle) resolves to the in-progress clone.
 */
function register(seen, source, clone) {
  seen.set(source, clone)
  return clone
}

function copyOwnEnumerable(source, target, seen) {
  for (const key of Object.keys(source)) {
    defineData(target, key, cloneValue(source[key], seen))
  }
  for (const sym of Object.getOwnPropertySymbols(source)) {
    // .call() because null-prototype sources have no methods of their own.
    if (Object.prototype.propertyIsEnumerable.call(source, sym)) {
      defineData(target, sym, cloneValue(source[sym], seen))
    }
  }
}

// defineProperty instead of assignment: reading `source[key]` already ran any
// getter (we snapshot the current VALUE), and defining — rather than assigning —
// cannot trigger setters the clone inherits from its prototype.
function defineData(target, key, value) {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true,
  })
}
