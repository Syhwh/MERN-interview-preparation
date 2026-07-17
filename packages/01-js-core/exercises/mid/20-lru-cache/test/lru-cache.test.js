import { describe, expect, it } from 'vitest'
import { LRUCache } from '../src/index.js'

describe('LRUCache — normal cases', () => {
  it('stores and retrieves values', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    expect(cache.get('a')).toBe(1)
    expect(cache.get('b')).toBe(2)
    expect(cache.size).toBe(2)
  })

  it('evicts the least-recently-used entry at capacity', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    cache.put('c', 3) // evicts 'a' (oldest, never touched)
    expect(cache.get('a')).toBeUndefined()
    expect(cache.get('b')).toBe(2)
    expect(cache.get('c')).toBe(3)
    expect(cache.size).toBe(2)
  })

  it('get refreshes recency so the touched key survives', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    cache.get('a') // 'a' is now most-recently-used
    cache.put('c', 3) // evicts 'b', not 'a'
    expect(cache.get('a')).toBe(1)
    expect(cache.has('b')).toBe(false)
    expect(cache.get('c')).toBe(3)
  })

  it('has reports presence', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    expect(cache.has('a')).toBe(true)
    expect(cache.has('z')).toBe(false)
  })
})

describe('LRUCache — edge cases', () => {
  it('throws RangeError for non-positive or non-integer capacity', () => {
    expect(() => new LRUCache(0)).toThrow(RangeError)
    expect(() => new LRUCache(-1)).toThrow(RangeError)
    expect(() => new LRUCache(1.5)).toThrow(RangeError)
    expect(() => new LRUCache(NaN)).toThrow(RangeError)
  })

  it('capacity 1: every new key evicts the previous', () => {
    const cache = new LRUCache(1)
    cache.put('a', 1)
    cache.put('b', 2)
    expect(cache.has('a')).toBe(false)
    expect(cache.get('b')).toBe(2)
    expect(cache.size).toBe(1)
  })

  it('get on a missing key returns undefined and creates nothing', () => {
    const cache = new LRUCache(2)
    expect(cache.get('nope')).toBeUndefined()
    expect(cache.size).toBe(0)
  })

  it('updating an existing key refreshes recency and does not grow size', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    cache.put('a', 10) // update — 'a' becomes most-recently-used
    expect(cache.size).toBe(2)
    expect(cache.get('a')).toBe(10)
    cache.put('c', 3) // evicts 'b' (now the LRU), not the refreshed 'a'
    expect(cache.has('a')).toBe(true)
    expect(cache.has('b')).toBe(false)
  })

  it('has does not count as an access (does not rescue a key)', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    cache.has('a') // must NOT refresh 'a'
    cache.put('c', 3) // 'a' is still the LRU → evicted
    expect(cache.has('a')).toBe(false)
    expect(cache.has('b')).toBe(true)
    expect(cache.has('c')).toBe(true)
  })

  it('tracks eviction order through mixed get/put access', () => {
    const cache = new LRUCache(3)
    cache.put('a', 1)
    cache.put('b', 2)
    cache.put('c', 3)
    cache.get('a') // recency: b, c, a
    cache.put('d', 4) // evicts 'b'
    expect(cache.has('b')).toBe(false)
    expect(cache.has('a')).toBe(true)
    expect(cache.has('c')).toBe(true)
    expect(cache.has('d')).toBe(true)
  })
})
