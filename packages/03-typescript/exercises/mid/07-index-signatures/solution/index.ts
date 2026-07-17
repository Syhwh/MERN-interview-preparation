/**
 * A string-keyed dictionary of `T` values — an index signature named once, reused
 * everywhere a `{ [key: string]: T }` is meant.
 */
export type Dictionary<T> = Record<string, T>

/**
 * Count items by the string key the callback returns. `counts[k]` is `number |
 * undefined` under `noUncheckedIndexedAccess`, so `?? 0` seeds the first hit.
 */
export function countBy<T>(items: readonly T[], keyFn: (item: T) => string): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const item of items) {
    const key = keyFn(item)
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}

/**
 * Read a value from a dictionary by key. Indexing a `Record<string, T>` under
 * `noUncheckedIndexedAccess` already yields `T | undefined`, so the honest return type
 * falls straight out of the read — no manual `in`/`hasOwn` check required for the type.
 */
export function safeGet<T>(dict: Record<string, T>, key: string): T | undefined {
  return dict[key]
}
