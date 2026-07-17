/**
 * A new array flattened by exactly one level. Non-array elements kept as-is.
 */
export function flattenOnce(arr) {
  // flat() defaults to depth 1 and leaves deeper arrays untouched.
  return arr.flat()
}

/**
 * A new array with all nesting removed, to arbitrary depth, via recursion.
 */
export function deepFlatten(arr) {
  const result = []
  for (const item of arr) {
    if (Array.isArray(item)) {
      result.push(...deepFlatten(item))
    } else {
      result.push(item)
    }
  }
  return result
}

/**
 * A Map from each distinct value to its occurrence count, using SameValueZero equality.
 */
export function countOccurrences(arr) {
  // Map keys use SameValueZero: NaN === NaN, +0 === -0, and values keep their identity
  // instead of being coerced to strings the way plain-object keys would be.
  const counts = new Map()
  for (const value of arr) {
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return counts
}

/**
 * The sum of every real number found in an arbitrarily nested array. Non-numbers and
 * NaN are ignored.
 */
export function sumNested(arr) {
  let total = 0
  for (const item of arr) {
    if (Array.isArray(item)) {
      total += sumNested(item)
    } else if (typeof item === 'number' && !Number.isNaN(item)) {
      total += item
    }
  }
  return total
}
