/**
 * Return the value unchanged, but preserve its *literal* type. The `const` type
 * parameter makes inference behave as if the caller wrote `as const`, so
 * `asConst('dark')` is typed `'dark'` rather than the widened `string` — the same
 * difference you see between `const x = 'dark'` and `let x = 'dark'`.
 */
export function asConst<const T>(value: T): T {
  return value
}

/**
 * Describe a primitive by its type: `"string: hi"`, `"number: 42"`,
 * `"boolean: true"`. The parameter is the primitive union `string | number |
 * boolean`, narrowed with `typeof`.
 */
export function describe(x: string | number | boolean): string {
  if (typeof x === 'string') return `string: ${x}`
  if (typeof x === 'number') return `number: ${x}`
  return `boolean: ${x}`
}

/**
 * Join a count and a word, pluralising the word unless the count is exactly 1:
 * `pluralize('cat', 1)` → `"1 cat"`, `pluralize('cat', 2)` → `"2 cats"`.
 */
export function pluralize(word: string, count: number): string {
  return `${count} ${count === 1 ? word : `${word}s`}`
}
