/**
 * A fixed-capacity Least-Recently-Used cache. See README.md for the full contract.
 *
 * Recency is encoded directly in the Map's insertion order: the front is the
 * least-recently-used key, the back is the most-recently-used.
 * @template K, V
 */
export class LRUCache {
  /** @type {Map<K, V>} */
  #map = new Map()
  /** @type {number} */
  #capacity

  /**
   * @param {number} capacity - positive integer max entries
   */
  constructor(capacity) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new RangeError('capacity must be a positive integer')
    }
    this.#capacity = capacity
  }

  /**
   * Get a value, refreshing its recency. Undefined if absent.
   * @param {K} key
   * @returns {V | undefined}
   */
  get(key) {
    if (!this.#map.has(key)) return undefined
    const value = this.#map.get(key)
    // delete + set moves the key to the newest position (most-recently-used).
    this.#map.delete(key)
    this.#map.set(key, value)
    return value
  }

  /**
   * Insert or update, refreshing recency; evicts the LRU entry when at capacity.
   * @param {K} key
   * @param {V} value
   */
  put(key, value) {
    // Re-inserting an existing key refreshes recency and keeps size unchanged.
    if (this.#map.has(key)) {
      this.#map.delete(key)
    } else if (this.#map.size >= this.#capacity) {
      // Evict before inserting so we never transiently exceed capacity.
      const lruKey = this.#map.keys().next().value
      this.#map.delete(lruKey)
    }
    this.#map.set(key, value)
  }

  /**
   * Whether the key is present, without changing recency.
   * @param {K} key
   * @returns {boolean}
   */
  has(key) {
    return this.#map.has(key)
  }

  /** @returns {number} */
  get size() {
    return this.#map.size
  }
}
