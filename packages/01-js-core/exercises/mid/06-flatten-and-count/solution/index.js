/**
 * A new array flattened by exactly one level. Non-array elements kept as-is.
 */
export function flattenOnce(arr) {
  // flat() defaults to depth 1 and leaves deeper arrays untouched.
  return arr.flat()
}

/**
 * A new array with all nesting removed, to arbitrary depth, via recursion.
 *
 * A self-referencing array throws a TypeError instead of recursing until the stack dies:
 * "Maximum call stack size exceeded" gives a caller nothing to act on, whereas naming the
 * cycle points straight at the bad data. `seen` tracks only the arrays on the current
 * path, so a value that legitimately appears twice as a sibling is not mistaken for one.
 */
export function deepFlatten(arr) {
  const result = []
  const walk = (current, seen) => {
    for (const item of current) {
      if (!Array.isArray(item)) {
        result.push(item)
        continue
      }
      if (seen.has(item)) {
        throw new TypeError('deepFlatten: input contains a circular reference')
      }
      seen.add(item)
      walk(item, seen)
      seen.delete(item)
    }
  }
  walk(arr, new Set([arr]))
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
  const walk = (current, seen) => {
    let total = 0
    for (const item of current) {
      if (Array.isArray(item)) {
        if (seen.has(item)) {
          throw new TypeError('sumNested: input contains a circular reference')
        }
        seen.add(item)
        total += walk(item, seen)
        seen.delete(item)
      } else if (typeof item === 'number' && !Number.isNaN(item)) {
        total += item
      }
    }
    return total
  }
  return walk(arr, new Set([arr]))
}
