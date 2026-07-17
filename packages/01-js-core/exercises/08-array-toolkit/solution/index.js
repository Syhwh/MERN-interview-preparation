/**
 * Yield the values of `items`, skipping sparse-array holes when the source is
 * an array. Non-array iterables go through the iteration protocol untouched.
 */
function* presentValues(items) {
  if (Array.isArray(items)) {
    // for...of would yield `undefined` for holes; the `in` check skips them
    // so keyFn callbacks never see values that were never written.
    for (let i = 0; i < items.length; i++) {
      if (i in items) yield items[i]
    }
  } else {
    yield* items
  }
}

/**
 * Flatten nested arrays up to `depth` levels into a new array.
 * See README.md for the full contract.
 *
 * @param {unknown[]} arr - Not mutated.
 * @param {number} [depth=1]
 * @returns {unknown[]}
 */
export function flattenDepth(arr, depth = 1) {
  if (!Array.isArray(arr)) {
    throw new TypeError(`flattenDepth expects an array, got ${typeof arr}`)
  }
  const out = []
  flattenInto(out, arr, depth)
  return out
}

// One shared output array threaded through the recursion: no per-level
// intermediates, no concat churn — O(total elements) overall.
function flattenInto(out, arr, depth) {
  for (let i = 0; i < arr.length; i++) {
    if (!(i in arr)) continue // hole — native flat() drops these at any depth
    const value = arr[i]
    if (depth >= 1 && Array.isArray(value)) {
      flattenInto(out, value, depth - 1)
    } else {
      out.push(value)
    }
  }
}

/**
 * Group items into a Map by the key `keyFn` derives.
 * See README.md for the full contract.
 *
 * @template T, K
 * @param {Iterable<T>} items - Not mutated.
 * @param {(item: T) => K} keyFn
 * @returns {Map<K, T[]>}
 */
export function groupBy(items, keyFn) {
  const groups = new Map()
  // Map gives us both requirements for free: SameValueZero key comparison
  // (NaN === NaN, objects by identity) and first-seen insertion order.
  for (const item of presentValues(items)) {
    const key = keyFn(item)
    const bucket = groups.get(key)
    if (bucket === undefined) {
      groups.set(key, [item])
    } else {
      bucket.push(item)
    }
  }
  return groups
}

/**
 * Keep the first occurrence per key (SameValueZero), in O(n).
 * See README.md for the full contract.
 *
 * @template T
 * @param {Iterable<T>} items - Not mutated.
 * @param {(item: T) => unknown} keyFn
 * @returns {T[]}
 */
export function uniqueBy(items, keyFn) {
  const seen = new Set() // SameValueZero membership in O(1) — no index scans
  const result = []
  for (const item of presentValues(items)) {
    const key = keyFn(item)
    if (!seen.has(key)) {
      seen.add(key)
      result.push(item)
    }
  }
  return result
}

/**
 * Split any iterable into arrays of `size` elements.
 * See README.md for the full contract.
 *
 * @template T
 * @param {Iterable<T>} items
 * @param {number} size - Must be a positive integer.
 * @returns {T[][]}
 */
export function chunk(items, size) {
  // Validate BEFORE touching the source: consuming a generator and then
  // throwing would be an observable, unrecoverable side effect.
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError(`chunk size must be a positive integer, got ${size}`)
  }
  const chunks = []
  let current = []
  for (const item of items) {
    current.push(item)
    if (current.length === size) {
      chunks.push(current)
      current = []
    }
  }
  if (current.length > 0) chunks.push(current)
  return chunks
}
