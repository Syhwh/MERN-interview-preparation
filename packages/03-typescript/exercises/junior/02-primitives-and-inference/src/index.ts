// This exercise is about the primitive types and how TypeScript *infers* them.
// The return types are already filled in (that is plumbing); you supply the
// parameter types — replace every `unknown` placeholder — plus the one piece of
// inference control on `asConst`, then write each body.

/**
 * Return the value unchanged while preserving its literal type, so
 * `asConst('dark')` is typed `'dark'` and not the widened `string`.
 *
 * TODO: add a `const` modifier to the type parameter (`<const T>`) so inference
 * keeps the literal — the same way `const x = 'dark'` keeps `'dark'` but
 * `let x = 'dark'` widens to `string`. Then return the value.
 */
export function asConst<T>(value: T): T {
  throw new Error('Not implemented')
}

/**
 * Describe a primitive by its type: `"string: hi"`, `"number: 42"`,
 * `"boolean: true"`.
 *
 * TODO: type the parameter as the primitive union it must accept, then narrow
 * with `typeof` and build the string.
 */
export function describe(x: unknown): string {
  throw new Error('Not implemented')
}

/**
 * `pluralize('cat', 1)` → `"1 cat"`; `pluralize('cat', 2)` → `"2 cats"`.
 *
 * TODO: pick the right primitive type for each parameter, then build the string.
 */
export function pluralize(word: unknown, count: unknown): string {
  throw new Error('Not implemented')
}
