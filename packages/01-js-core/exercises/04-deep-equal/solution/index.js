/** SameValueZero: like ===, except NaN equals NaN (and unlike Object.is, +0 equals -0). */
function sameValueZero(x, y) {
  return x === y || (x !== x && y !== y)
}

export function deepEqual(a, b) {
  return equal(a, b, new WeakMap())
}

/**
 * `pending` maps a → set of b's currently being compared against a *on the
 * stack*. Re-entering a pending pair means we followed a cycle: assume equal
 * (coinduction) — if the structures differ anywhere, some non-cyclic field
 * will still report false.
 */
function equal(a, b, pending) {
  // Fast path: all primitives, NaN, ±0, and reference-identical objects.
  if (sameValueZero(a, b)) return true

  // Everything past here needs two distinct non-null objects. Functions land
  // here too and fail — reference equality only, by design.
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false
  }

  // Prototype identity gate: kills object-vs-array, plain-vs-null-proto,
  // Uint8Array-vs-Int8Array, boxed-vs-plain, class-vs-literal in one check.
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false

  let partners = pending.get(a)
  if (partners === undefined) {
    partners = new WeakSet()
    pending.set(a, partners)
  } else if (partners.has(b)) {
    return true // cycle: this exact pair is already being compared above us
  }

  partners.add(b)
  try {
    return compare(a, b, pending)
  } finally {
    // Unwind the mark with the stack frame. A mark that survives would turn
    // "this pair compared unequal" into a cached "equal" on a later probe
    // (Set matching legitimately re-compares pairs).
    partners.delete(b)
  }
}

function compare(a, b, pending) {
  if (a instanceof Date) {
    // Invalid dates have NaN time — SameValueZero makes them equal each other.
    return sameValueZero(a.getTime(), b.getTime())
  }
  if (a instanceof RegExp) return a.source === b.source && a.flags === b.flags
  if (a instanceof Number || a instanceof String || a instanceof Boolean) {
    return sameValueZero(a.valueOf(), b.valueOf())
  }
  if (Array.isArray(a)) return compareArrays(a, b, pending)
  if (a instanceof Map) return compareMaps(a, b, pending)
  if (a instanceof Set) return compareSets(a, b, pending)
  if (a instanceof ArrayBuffer) {
    return sameBytes(new Uint8Array(a), new Uint8Array(b))
  }
  if (ArrayBuffer.isView(a)) {
    // Covers every TypedArray and DataView; the prototype gate already
    // guaranteed both sides are the same view type. Compare the view's own
    // byte range — not the whole underlying buffer.
    return sameBytes(
      new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
      new Uint8Array(b.buffer, b.byteOffset, b.byteLength),
    )
  }
  return compareObjects(a, b, pending)
}

function compareArrays(a, b, pending) {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i += 1) {
    const present = i in a
    // A sparse hole only matches another hole — never an explicit undefined.
    if (present !== i in b) return false
    if (present && !equal(a[i], b[i], pending)) return false
  }
  return true
}

function compareMaps(a, b, pending) {
  if (a.size !== b.size) return false
  for (const [key, value] of a) {
    // Map.prototype.has IS SameValueZero — identity key matching for free.
    // Equal sizes + every a-key found in b implies the key sets match exactly.
    if (!b.has(key)) return false
    if (!equal(value, b.get(key), pending)) return false
  }
  return true
}

function compareSets(a, b, pending) {
  if (a.size !== b.size) return false
  const candidates = [...b]
  const used = new Array(candidates.length).fill(false)
  // Greedy matching is safe because deep equality is an equivalence relation:
  // within an equivalence class any partner is as good as any other. Consuming
  // partners (`used`) makes multiplicity count.
  for (const item of a) {
    let matched = false
    for (let i = 0; i < candidates.length && !matched; i += 1) {
      if (!used[i] && equal(item, candidates[i], pending)) {
        used[i] = true
        matched = true
      }
    }
    if (!matched) return false
  }
  return true
}

function compareObjects(a, b, pending) {
  const keys = ownEnumerableKeys(a)
  // Key-count check distinguishes { a: 1 } from { a: 1, b: undefined }.
  if (keys.length !== ownEnumerableKeys(b).length) return false
  for (const key of keys) {
    // hasOwn, not a value read: distinguishes a missing key from one that is
    // present with the value undefined.
    if (!Object.hasOwn(b, key)) return false
    if (!equal(a[key], b[key], pending)) return false
  }
  return true
}

/** Own enumerable string keys plus own enumerable symbol keys. */
function ownEnumerableKeys(obj) {
  const keys = Object.keys(obj)
  for (const sym of Object.getOwnPropertySymbols(obj)) {
    if (Object.getOwnPropertyDescriptor(obj, sym).enumerable) keys.push(sym)
  }
  return keys
}

function sameBytes(x, y) {
  if (x.length !== y.length) return false
  for (let i = 0; i < x.length; i += 1) {
    if (x[i] !== y[i]) return false
  }
  return true
}
