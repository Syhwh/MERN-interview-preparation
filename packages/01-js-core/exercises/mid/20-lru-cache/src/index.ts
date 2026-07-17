// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A fixed-capacity Least-Recently-Used cache. See README.md for the full contract.
 */
export class LRUCache<K, V> {
  /** @param capacity positive integer max entries */
  constructor(capacity: number) {
    void capacity
    throw new Error('Not implemented')
  }

  /** Get a value, refreshing its recency. Undefined if absent. */
  get(key: K): V | undefined {
    void key
    throw new Error('Not implemented')
  }

  /** Insert or update, refreshing recency; evicts the LRU entry when at capacity. */
  put(key: K, value: V): void {
    void key
    void value
    throw new Error('Not implemented')
  }

  /** Whether the key is present, without changing recency. */
  has(key: K): boolean {
    void key
    throw new Error('Not implemented')
  }

  get size(): number {
    throw new Error('Not implemented')
  }
}
