import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { LRUCache } from '../src/index.js'

describe('LRUCache — correctness', () => {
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

  it('has reports presence for present and absent keys', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    expect(cache.has('a')).toBe(true)
    expect(cache.has('z')).toBe(false)
  })
})

describe('LRUCache — recency semantics', () => {
  it('get refreshes recency so the touched key survives eviction', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    cache.get('a') // 'a' is now most-recently-used
    cache.put('c', 3) // evicts 'b', not 'a'
    expect(cache.get('a')).toBe(1)
    expect(cache.has('b')).toBe(false)
    expect(cache.get('c')).toBe(3)
  })

  it('updating an existing key refreshes recency and does not grow size', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    cache.put('a', 10) // update — 'a' becomes most-recently-used, size stays 2
    expect(cache.size).toBe(2)
    expect(cache.get('a')).toBe(10)
    cache.put('c', 3) // evicts 'b' (now the LRU), not the refreshed 'a'
    expect(cache.has('a')).toBe(true)
    expect(cache.has('b')).toBe(false)
  })

  it('has does NOT count as an access (does not rescue a key)', () => {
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
    cache.get('a') // recency (LRU→MRU): b, c, a
    cache.put('d', 4) // evicts 'b'
    expect(cache.has('b')).toBe(false)
    expect(cache.has('a')).toBe(true)
    expect(cache.has('c')).toBe(true)
    expect(cache.has('d')).toBe(true)
  })
})

describe('LRUCache — input validation', () => {
  it('throws RangeError for non-positive, non-integer, NaN, or Infinite capacity', () => {
    expect(() => new LRUCache(0)).toThrow(RangeError)
    expect(() => new LRUCache(-1)).toThrow(RangeError)
    expect(() => new LRUCache(1.5)).toThrow(RangeError)
    expect(() => new LRUCache(Number.NaN)).toThrow(RangeError)
    expect(() => new LRUCache(Number.POSITIVE_INFINITY)).toThrow(RangeError)
  })
})

describe('LRUCache — defined behavior for tricky inputs', () => {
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

  it('stores an undefined value — has distinguishes present-undefined from absent', () => {
    const cache = new LRUCache(2)
    cache.put('a', undefined)
    expect(cache.size).toBe(1)
    expect(cache.has('a')).toBe(true) // present…
    expect(cache.get('a')).toBeUndefined() // …with an undefined value
    expect(cache.has('b')).toBe(false) // genuinely absent
  })

  it('keys are compared by identity/SameValueZero (objects by reference, NaN as one key)', () => {
    const cache = new LRUCache(3)
    const k1 = { id: 1 }
    const k2 = { id: 1 } // structurally equal but a different reference
    cache.put(k1, 'first')
    cache.put(k2, 'second')
    expect(cache.get(k1)).toBe('first')
    expect(cache.get(k2)).toBe('second')
    expect(cache.get({ id: 1 })).toBeUndefined() // yet another reference

    cache.put(Number.NaN, 'nan')
    expect(cache.get(Number.NaN)).toBe('nan') // NaN keys collapse to one entry
  })
})

describe('LRUCache — purity & determinism', () => {
  it('stores value references without cloning or mutating them', () => {
    const value = deepFreeze({ payload: [1, 2, 3] })
    const cache = new LRUCache(2)
    cache.put('k', value)
    expect(cache.get('k')).toBe(value)
  })

  it('repeated get of the same key is deterministic and stable', () => {
    const cache = new LRUCache(2)
    cache.put('a', 1)
    cache.put('b', 2)
    expectDeterministic(() => cache.get('a'))
    expect(cache.size).toBe(2)
  })
})

describe('LRUCache — eviction correctness at scale', () => {
  // Only the most-recently-used `capacity` entries may survive an unbounded write
  // stream. A cache that grows without bound, or scans to find the LRU, fails here.
  const CAP = 1000
  const N = 100_000

  it('never exceeds capacity and keeps exactly the most-recent window', () => {
    const cache = new LRUCache(CAP)
    for (let i = 0; i < N; i++) cache.put(i, i * 2)
    expect(cache.size).toBe(CAP)

    // The last CAP keys are present; everything older was evicted.
    for (let i = N - CAP; i < N; i++) {
      expect(cache.get(i)).toBe(i * 2)
    }
    expect(cache.has(N - CAP - 1)).toBe(false)
    expect(cache.has(0)).toBe(false)
  })

  it('get-refreshed keys survive a large eviction stream that stale keys do not', () => {
    const cache = new LRUCache(CAP)
    for (let i = 0; i < CAP; i++) cache.put(i, i)
    cache.get(0) // refresh key 0 to most-recently-used

    // Insert CAP-1 fresh keys: this evicts the CAP-1 oldest, but key 0 was refreshed.
    for (let i = CAP; i < 2 * CAP - 1; i++) cache.put(i, i)
    expect(cache.has(0)).toBe(true)
    expect(cache.has(1)).toBe(false) // key 1 was the true LRU and got evicted
    expect(cache.size).toBe(CAP)
  })
})
