/**
 * Type guard: narrows `unknown` to `string`.
 */
export function isString(x: unknown): x is string {
  throw new Error('Not implemented')
}

/**
 * Type guard: narrows `unknown` to `number`.
 */
export function isNumber(x: unknown): x is number {
  throw new Error('Not implemented')
}

/**
 * Type guard: narrows away `null` and `undefined`, keeping the rest of `T`.
 */
export function isDefined<T>(x: T): x is NonNullable<T> {
  throw new Error('Not implemented')
}

/**
 * Exhaustiveness helper. Only callable where `x` has been narrowed to `never`;
 * always throws at runtime. See README.md.
 */
export function assertNever(x: never): never {
  throw new Error('Not implemented')
}

/**
 * Describe a value by narrowing the union to each concrete member.
 */
export function describe(x: string | number | Date): string {
  throw new Error('Not implemented')
}
