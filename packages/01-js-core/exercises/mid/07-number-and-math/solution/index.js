/**
 * Constrain `n` to the inclusive range [min, max].
 */
export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n))
}

/**
 * Round `n` to `decimals` decimal places (standard half-up scaling).
 * Note: IEEE-754 means some halves surprise — roundTo(1.005, 2) === 1.
 */
export function roundTo(n, decimals) {
  const factor = 10 ** decimals
  return Math.round(n * factor) / factor
}

/**
 * Half-open membership: true iff start <= n < end.
 */
export function inRange(n, start, end) {
  return n >= start && n < end
}

/**
 * Arithmetic mean of `arr`. Empty array → NaN.
 */
export function average(arr) {
  if (arr.length === 0) return NaN
  return arr.reduce((sum, x) => sum + x, 0) / arr.length
}

/**
 * Numbers from `start` up to (exclusive) `end`, stepping by the magnitude `step`.
 * Direction is inferred from start vs end. start === end → [].
 */
export function range(start, end, step = 1) {
  const magnitude = Math.abs(step)
  // Guard against a zero step: without this the loop would never advance.
  if (magnitude === 0) throw new RangeError('step must be non-zero')

  const result = []
  if (start < end) {
    for (let n = start; n < end; n += magnitude) result.push(n)
  } else {
    for (let n = start; n > end; n -= magnitude) result.push(n)
  }
  return result
}
