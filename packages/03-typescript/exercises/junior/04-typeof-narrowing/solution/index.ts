/**
 * Format a string-or-number for display. Narrowing with `typeof` splits the
 * union: in the `'string'` branch `x` is a `string` (so `.toUpperCase()` is
 * available), and in the other branch it is a `number` (so `.toFixed()` is).
 */
export function format(x: string | number): string {
  if (typeof x === 'string') {
    // x: string here — string methods are safe, no cast needed.
    return x.toUpperCase()
  }
  // x: number here — the string branch is ruled out.
  return x.toFixed(2)
}

/**
 * Length of a string or an array. A string's length ignores surrounding
 * whitespace (we `trim()` first); an array's length is its element count.
 * `.trim()` exists only on `string`, so we must narrow before calling it.
 */
export function lengthOf(x: string | unknown[]): number {
  if (typeof x === 'string') {
    // x: string — `.trim()` is only valid because the array branch is gone.
    return x.trim().length
  }
  // x: unknown[] here.
  return x.length
}

/**
 * Describe a nullable value. Narrow `null` away first (a truthiness/`=== null`
 * check), then use `typeof` to tell `string` from `number`.
 */
export function describeValue(x: string | number | null): string {
  if (x === null) {
    // x: null here.
    return 'nothing'
  }
  if (typeof x === 'string') {
    // x: string here.
    return `string: ${x}`
  }
  // x: number here — `null` and `string` are both ruled out.
  return `number: ${x}`
}
