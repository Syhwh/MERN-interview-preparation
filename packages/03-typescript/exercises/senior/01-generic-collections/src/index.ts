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
 * each bucket. `Partial` is deliberate: unfilled buckets read as `T[] | undefined`.
 */
export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Partial<Record<K, T[]>> {
  throw new Error('Not implemented')
}

/**
 * Map each key to a single item — on duplicate keys the last item wins.
 */
export function keyBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Partial<Record<K, T>> {
  throw new Error('Not implemented')
}

/**
 * Split `items` in a single pass, preserving relative order on both sides.
 * A type-guard predicate narrows the tuple; a boolean predicate keeps `[T[], T[]]`.
 */
export function partition<T, S extends T>(
  items: readonly T[],
  predicate: (item: T) => item is S,
): [S[], Exclude<T, S>[]]
export function partition<T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
): [T[], T[]]
export function partition<T>(
  items: readonly T[],
  predicate: (item: T) => boolean,
): [T[], T[]] {
  throw new Error('Not implemented')
}
