/**
 * Sum of `fn(element)` across `arr`. Empty array → 0.
 */
export function sumBy(arr, fn) {
  return arr.reduce((total, element) => total + fn(element), 0)
}

/**
 * The element whose `fn(element)` is largest. Ties → first. Empty array → undefined.
 */
export function maxBy(arr, fn) {
  if (arr.length === 0) return undefined
  let best = arr[0]
  let bestValue = fn(best)
  for (let i = 1; i < arr.length; i++) {
    const value = fn(arr[i])
    // Strict `>` keeps the first element on ties.
    if (value > bestValue) {
      best = arr[i]
      bestValue = value
    }
  }
  return best
}

/**
 * Maps each `String(fn(element))` to the number of elements that produced it.
 */
export function countBy(arr, fn) {
  return arr.reduce((counts, element) => {
    const key = String(fn(element))
    counts[key] = (counts[key] ?? 0) + 1
    return counts
  }, {})
}

/**
 * A new array of `element[key]` for each element.
 */
export function pluck(arr, key) {
  return arr.map((element) => element[key])
}

/**
 * A new, stably sorted array ordered by `element[key]`. Never mutates `arr`.
 */
export function sortByKey(arr, key, dir = 'asc') {
  const sign = dir === 'desc' ? -1 : 1
  // Copy first: Array.prototype.sort mutates in place, and it is guaranteed stable.
  return [...arr].sort((a, b) => {
    const av = a[key]
    const bv = b[key]
    if (av < bv) return -1 * sign
    if (av > bv) return 1 * sign
    return 0
  })
}
