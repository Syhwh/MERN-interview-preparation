/**
 * Type guard: narrows `unknown` to `string`. `typeof` is the canonical runtime
 * check, and the `x is string` predicate tells the compiler about it.
 */
export function isString(x: unknown): x is string {
  return typeof x === 'string'
}

/**
 * Type guard: narrows `unknown` to `number`.
 */
export function isNumber(x: unknown): x is number {
  return typeof x === 'number'
}

/**
 * Type guard: narrows away `null` and `undefined`. `NonNullable<T>` strips both,
 * so a `string | null | undefined` narrows to `string` in the truthy branch.
 */
export function isDefined<T>(x: T): x is NonNullable<T> {
  return x !== null && x !== undefined
}

/**
 * Exhaustiveness helper. If a `switch` over a union is complete, the `default`
 * branch sees `x: never` and this compiles; add a union member without a case and
 * the call stops type-checking — a compile-time reminder to handle it. Throws if
 * ever reached at runtime (i.e. an unexpected value slipped through).
 */
export function assertNever(x: never): never {
  throw new Error(`Unexpected value: ${String(x)}`)
}

/**
 * Describe a value by narrowing the union member by member. The guards drive the
 * narrowing; after `string` and `number` are ruled out, `x` is `Date`.
 */
export function describe(x: string | number | Date): string {
  if (isString(x)) return `string of length ${x.length}`
  if (isNumber(x)) return `number ${x.toFixed(2)}`
  return `date ${x.toISOString()}`
}
