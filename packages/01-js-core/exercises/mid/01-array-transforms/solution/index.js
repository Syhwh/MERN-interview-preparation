/**
 * Sum of `fn(element)` across `arr`. Empty array → 0.
 */
export function sumBy(arr, fn) {
  return arr.reduce((total, element) => total + fn(element), 0)
}

/**
 * The element whose `fn(element)` is largest. Ties → first. Empty array → undefined.
 *
 * `NaN` never wins: every comparison against it is false, so a leading `NaN` would pin
 * itself as the max and make the result depend on input order. An explicit displacement
 * rule lets the first real value take over. All-`NaN` falls back to the first element.
 */
export function maxBy(arr, fn) {
  if (arr.length === 0) return undefined
  let best = arr[0]
  let bestValue = fn(best)
  for (let i = 1; i < arr.length; i++) {
    const value = fn(arr[i])
    // Strict `>` keeps the first element on ties.
    const displacesNaN = Number.isNaN(bestValue) && !Number.isNaN(value)
    if (value > bestValue || displacesNaN) {
      best = arr[i]
      bestValue = value
    }
  }
  return best
}

/**
 * Maps each `String(fn(element))` to the number of elements that produced it.
 *
 * Tallies in a `Map`, not directly on the result object. Accumulating with
 * `counts[key] = (counts[key] ?? 0) + 1` reads through `Object.prototype`: a key of
 * `'constructor'` or `'toString'` finds an inherited function, `??` doesn't fire because
 * a function isn't nullish, and `+ 1` string-concatenates into garbage. A key of
 * `'__proto__'` is worse — the inherited setter rejects the write and the tally is lost
 * silently. A `Map` has no such keys; `define` then materializes a plain object without
 * routing through that setter.
 */
export function countBy(arr, fn) {
  const counts = new Map()
  for (const element of arr) {
    const key = String(fn(element))
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  const result = {}
  for (const [key, count] of counts) {
    Object.defineProperty(result, key, {
      value: count,
      writable: true,
      enumerable: true,
      configurable: true,
    })
  }
  return result
}

/**
 * A new array of `element[key]` for each element.
 */
export function pluck(arr, key) {
  return arr.map((element) => element[key])
}

/**
 * A value that cannot be ordered against anything — every `<` and `>` involving it is
 * false, so a comparator that only asks those questions calls it equal to everything and
 * stops being transitive. `sort` may then leave the array arbitrarily jumbled.
 */
const isUnordered = (value) => value === undefined || Number.isNaN(value)

/**
 * A new, stably sorted array ordered by `element[key]`. Never mutates `arr`.
 *
 * Missing keys (and `NaN`) sink to the end in **both** directions, matching SQL's
 * `NULLS LAST` and `Array.prototype.sort`'s own treatment of `undefined`.
 */
export function sortByKey(arr, key, dir = 'asc') {
  const sign = dir === 'desc' ? -1 : 1
  // Copy first: Array.prototype.sort mutates in place, and it is guaranteed stable.
  return [...arr].sort((a, b) => {
    const av = a[key]
    const bv = b[key]
    // Sign is deliberately not applied here — reversing direction must not float the
    // unordered values to the top.
    if (isUnordered(av) || isUnordered(bv)) {
      if (isUnordered(av) && isUnordered(bv)) return 0
      return isUnordered(av) ? 1 : -1
    }
    if (av < bv) return -1 * sign
    if (av > bv) return 1 * sign
    return 0
  })
}
