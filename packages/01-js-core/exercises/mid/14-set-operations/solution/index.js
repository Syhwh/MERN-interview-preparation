/**
 * Elements in `a` or `b`, de-duplicated, first-seen order.
 * @template T
 * @param {Iterable<T>} a
 * @param {Iterable<T>} b
 * @returns {T[]}
 */
export function union(a, b) {
  // Set constructor de-dupes with SameValueZero; spread preserves insertion order.
  return [...new Set([...a, ...b])]
}

/**
 * Elements present in both `a` and `b`, in `a`'s order, de-duplicated.
 * @template T
 * @param {Iterable<T>} a
 * @param {Iterable<T>} b
 * @returns {T[]}
 */
export function intersection(a, b) {
  const inB = new Set(b)
  const seen = new Set()
  const result = []
  for (const value of a) {
    if (inB.has(value) && !seen.has(value)) {
      seen.add(value)
      result.push(value)
    }
  }
  return result
}

/**
 * Elements in `a` but not in `b`, in `a`'s order, de-duplicated.
 * @template T
 * @param {Iterable<T>} a
 * @param {Iterable<T>} b
 * @returns {T[]}
 */
export function difference(a, b) {
  const inB = new Set(b)
  const seen = new Set()
  const result = []
  for (const value of a) {
    if (!inB.has(value) && !seen.has(value)) {
      seen.add(value)
      result.push(value)
    }
  }
  return result
}

/**
 * Elements in exactly one of `a` or `b`: a-only then b-only.
 * @template T
 * @param {Iterable<T>} a
 * @param {Iterable<T>} b
 * @returns {T[]}
 */
export function symmetricDifference(a, b) {
  return [...difference(a, b), ...difference(b, a)]
}

/**
 * True if every element of `a` is in `b`.
 * @template T
 * @param {Iterable<T>} a
 * @param {Iterable<T>} b
 * @returns {boolean}
 */
export function isSubset(a, b) {
  const inB = new Set(b)
  for (const value of a) {
    if (!inB.has(value)) return false
  }
  return true
}

/**
 * The input with duplicates removed, first-seen order preserved.
 * @template T
 * @param {Iterable<T>} arr
 * @returns {T[]}
 */
export function dedupe(arr) {
  return [...new Set(arr)]
}
