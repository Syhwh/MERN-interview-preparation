// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A fixed-capacity Least-Recently-Used cache. See README.md for the full contract.
 * @template K, V
 */
export class LRUCache {
  /**
   * @param {number} capacity - positive integer max entries
   */
  constructor(capacity) {
    throw new Error('Not implemented')
  }

  /**
   * Get a value, refreshing its recency. Undefined if absent.
   * @param {K} key
   * @returns {V | undefined}
   */
  get(key) {
    throw new Error('Not implemented')
  }

  /**
   * Insert or update, refreshing recency; evicts the LRU entry when at capacity.
   * @param {K} key
   * @param {V} value
   */
  put(key, value) {
    throw new Error('Not implemented')
  }

  /**
   * Whether the key is present, without changing recency.
   * @param {K} key
   * @returns {boolean}
   */
  has(key) {
    throw new Error('Not implemented')
  }

  /** @returns {number} */
  get size() {
    throw new Error('Not implemented')
  }
}
