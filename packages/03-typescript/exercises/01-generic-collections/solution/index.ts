/**
 * Copy the requested keys onto a fresh object.
 *
 * Presence is checked before copying: an optional property that is absent stays
 * absent instead of becoming an `undefined` placeholder — which also keeps the
 * assignment legal under `exactOptionalPropertyTypes`.
 */
export function pick<T, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  // Sole cast: the empty object only satisfies Pick<T, K> once the loop has run.
  const result = {} as Pick<T, K>
  for (const key of keys) {
    // `in` (rather than a truthiness read) distinguishes "absent" from
    // "present but undefined", and works for symbol keys.
    if (key in Object(obj)) {
      result[key] = obj[key]
    }
  }
  return result
}

/**
 * Bucket items by the key the callback returns, preserving source order inside
 * each bucket. `Partial` is deliberate: unfilled buckets read as `T[] | undefined`,
 * which is exactly what `noUncheckedIndexedAccess` demands.
 */
export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Partial<Record<K, T[]>> {
  // Null prototype: a '__proto__' key must become an own property instead of
  // silently rewiring the object's prototype.
  const groups: Partial<Record<K, T[]>> = Object.create(null)
  items.forEach((item, index) => {
    const groupKey = key(item, index)
    const bucket = groups[groupKey]
    if (bucket) {
      bucket.push(item)
    } else {
      groups[groupKey] = [item]
    }
  })
  return groups
}

/**
 * Map each key to a single item — on duplicate keys the last item wins
 * (plain overwrite in source order).
 */
export function keyBy<T, K extends PropertyKey>(
  items: readonly T[],
  key: (item: T, index: number) => K,
): Partial<Record<K, T>> {
  const result: Partial<Record<K, T>> = Object.create(null)
  items.forEach((item, index) => {
    result[key(item, index)] = item
  })
  return result
}

/**
 * Split `items` in a single pass, preserving relative order on both sides.
 *
 * The guard overload carries the predicate's narrowing into the tuple type;
 * the boolean overload keeps both sides as `T[]`. The implementation signature
 * is intentionally the loosest of the three — only the overloads are public.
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
  const pass: T[] = []
  const fail: T[] = []
  for (const item of items) {
    ;(predicate(item) ? pass : fail).push(item)
  }
  return [pass, fail]
}
