/**
 * Copy the requested keys onto a fresh object.
 *
 * Keys whose property is absent at runtime are omitted (never written as an
 * `undefined` placeholder). Symbol keys are supported. See README.md.
 */
export function pick<T, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  throw new Error('Not implemented')
}

/**
 * Bucket items by the key the callback returns, preserving source order inside
 * each bucket.
 *
 * TODO: refine the return type. An accessed bucket may not exist, so a caller
 * should be forced to handle `undefined` — decide how to express that (the
 * type-level test pins it). The placeholder below is deliberately too loose.
 */
export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Record<K, T[]> {
  throw new Error('Not implemented')
}

/**
 * Map each key to a single item — on duplicate keys the last item wins.
 *
 * TODO: refine the return type the same way as `groupBy` — a looked-up key may
 * be absent.
 */
export function keyBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Record<K, T> {
  throw new Error('Not implemented')
}

/**
 * Split `items` in a single pass, preserving relative order on both sides.
 *
 * TODO: add the typed public surface above this implementation signature so a
 * **type-guard** predicate narrows the result to `[S[], Exclude<T, S>[]]` while
 * a plain boolean predicate keeps `[T[], T[]]` (the type-level test pins both).
 */
export function partition<T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
): [T[], T[]] {
  throw new Error('Not implemented')
}
