// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A mini DataLoader that batches `.load(id)` calls made within the same tick.
 *
 * See README.md for the full contract.
 */

export interface Loader<K, V> {
  load(id: K): Promise<V>
}

/**
 * Create a mini DataLoader. All `.load(id)` calls made within the same tick are
 * collected and passed once to `batchFn(ids)` on a microtask; each caller is resolved
 * with the result at its index.
 */
export function createLoader<K, V>(
  batchFn: (ids: K[]) => Promise<V[]> | V[],
): Loader<K, V> {
  void batchFn
  throw new Error('Not implemented')
}
