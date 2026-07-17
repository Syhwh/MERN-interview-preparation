/**
 * A string-keyed dictionary of `T` values.
 * TODO: type this as `Record<string, T>`.
 */
export type Dictionary<T> = never // TODO

/**
 * Count items by the string key the callback returns.
 */
export function countBy<T>(items: readonly T[], keyFn: (item: T) => string): Record<string, number> {
  throw new Error('Not implemented')
}

/**
 * Read a value from a dictionary by key, returning `undefined` when the key is absent.
 * Honor `noUncheckedIndexedAccess`: the return type must include `undefined`.
 */
export function safeGet<T>(dict: Record<string, T>, key: string): T | undefined {
  throw new Error('Not implemented')
}
