/**
 * Format a string-or-number for display.
 *
 * TODO: narrow the union with `typeof`. In the `'string'` branch, return the
 * string upper-cased. Otherwise it is a `number` — return it with two decimals
 * (`.toFixed(2)`). No casts: let `typeof` do the narrowing.
 */
export function format(x: string | number): string {
  throw new Error('Not implemented')
}

/**
 * Length of a string or an array. For a string, ignore surrounding whitespace
 * (trim it first). For an array, return the element count.
 *
 * TODO: `.trim()` only exists on `string`, so narrow with `typeof` before you
 * call it. In the other branch `x` is `unknown[]` and `.length` is fine.
 */
export function lengthOf(x: string | unknown[]): number {
  throw new Error('Not implemented')
}

/**
 * Describe a nullable value: `null` → `"nothing"`, a string → `"string: <x>"`,
 * a number → `"number: <x>"`.
 *
 * TODO: narrow `null` away first (`x === null`), then use `typeof` to tell a
 * string from a number. `0` and `''` are values, not `null` — keep them.
 */
export function describeValue(x: string | number | null): string {
  throw new Error('Not implemented')
}
