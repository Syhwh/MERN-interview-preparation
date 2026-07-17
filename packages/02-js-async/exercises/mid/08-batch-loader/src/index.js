// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Create a mini DataLoader. All `.load(id)` calls made within the same tick are
 * collected and passed once to `batchFn(ids)` on a microtask; each caller is resolved
 * with the result at its index.
 *
 * @template K, V
 * @param {(ids: K[]) => Promise<V[]> | V[]} batchFn - Resolve an array of values, one per id, by index.
 * @returns {{ load(id: K): Promise<V> }}
 */
export function createLoader(batchFn) {
  throw new Error('Not implemented')
}
