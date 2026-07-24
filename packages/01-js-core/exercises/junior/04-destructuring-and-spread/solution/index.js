/**
 * Swap the two elements of a pair. Returns a NEW `[b, a]`; the input is never mutated.
 *
 * Array destructuring names the two elements, and a fresh array literal puts them back in
 * the other order — no temp variable, no in-place swap.
 */
export function swap(pair) {
  const [a, b] = pair
  return [b, a]
}

/**
 * Merge `overrides` on top of `defaults` into a NEW object. On a key collision the value
 * from `overrides` wins. Neither input is mutated.
 *
 * Spreading `defaults` first then `overrides` copies both into a fresh object; because the
 * later spread's keys are written last, `overrides` wins every collision.
 */
export function mergeConfig(defaults, overrides) {
  return { ...defaults, ...overrides }
}

/**
 * The first element of `arr`, or `undefined` if `arr` is empty. The input is never mutated.
 *
 * Destructuring the first slot reads it directly and yields `undefined` for an empty array.
 */
export function head(arr) {
  const [first] = arr
  return first
}

/**
 * A NEW array of every element of `arr` except the first. Empty/single-element input →
 * `[]`. The input is never mutated.
 *
 * A rest element in the destructuring pattern collects "everything after the first" into a
 * brand-new array.
 */
export function rest(arr) {
  const [, ...tail] = arr
  return tail
}
