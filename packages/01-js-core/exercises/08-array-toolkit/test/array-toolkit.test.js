import { describe, expect, it, vi } from 'vitest'
import { chunk, flattenDepth, groupBy, uniqueBy } from '../src/index.js'

describe('array toolkit — normal cases', () => {
  describe('flattenDepth', () => {
    it('flattens one level by default', () => {
      expect(flattenDepth([1, [2, 3], [4, [5]]])).toEqual([1, 2, 3, 4, [5]])
    })

    it('flattens to the requested depth, including Infinity', () => {
      const nested = [1, [2, [3, [4, [5]]]]]
      expect(flattenDepth(nested, 2)).toEqual([1, 2, 3, [4, [5]]])
      expect(flattenDepth(nested, Infinity)).toEqual([1, 2, 3, 4, 5])
    })
  })

  describe('groupBy', () => {
    it('groups items into a Map by the derived key', () => {
      const people = [
        { name: 'Ada', role: 'eng' },
        { name: 'Grace', role: 'eng' },
        { name: 'Lin', role: 'design' },
      ]
      const byRole = groupBy(people, (p) => p.role)
      expect(byRole).toBeInstanceOf(Map)
      expect(byRole.size).toBe(2)
      expect(byRole.get('eng')).toEqual([people[0], people[1]])
      expect(byRole.get('design')).toEqual([people[2]])
    })

    it('preserves first-seen key insertion order', () => {
      const grouped = groupBy([6, 1, 8, 3, 4], (n) => (n % 2 === 0 ? 'even' : 'odd'))
      expect([...grouped.keys()]).toEqual(['even', 'odd'])
      expect(grouped.get('even')).toEqual([6, 8, 4])
      expect(grouped.get('odd')).toEqual([1, 3])
    })
  })

  describe('uniqueBy', () => {
    it('keeps the first occurrence per key', () => {
      const items = [
        { id: 1, v: 'first' },
        { id: 2, v: 'second' },
        { id: 1, v: 'dupe' },
      ]
      expect(uniqueBy(items, (x) => x.id)).toEqual([items[0], items[1]])
    })
  })

  describe('chunk', () => {
    it('splits into fixed-size chunks; the last chunk may be short', () => {
      expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
      expect(chunk([1, 2, 3, 4], 2)).toEqual([
        [1, 2],
        [3, 4],
      ])
    })
  })
})

describe('array toolkit — edge cases', () => {
  describe('flattenDepth', () => {
    it('depth 0 returns a fresh, dense shallow copy (native flat(0) semantics)', () => {
      const inner = [2]
      const input = [1, inner]
      const result = flattenDepth(input, 0)
      expect(result).toEqual([1, inner])
      expect(result).not.toBe(input)
      expect(result[1]).toBe(inner) // shallow: nested arrays shared by reference
      // eslint-disable-next-line no-sparse-arrays
      expect(flattenDepth([1, , 2], 0)).toEqual([1, 2]) // holes dropped even at depth 0
    })

    it('handles empty arrays at any depth', () => {
      expect(flattenDepth([])).toEqual([])
      expect(flattenDepth([[], [[]]], Infinity)).toEqual([])
    })

    it('skips sparse-array holes at every level', () => {
      // eslint-disable-next-line no-sparse-arrays
      expect(flattenDepth([1, , 2, [3, , 4]], 1)).toEqual([1, 2, 3, 4])
    })

    it('flattens only arrays — other iterables pass through intact', () => {
      const set = new Set([1, 2])
      expect(flattenDepth([set, 'ab', [3]], 1)).toEqual([set, 'ab', 3])
    })

    it('does not mutate the input or its nested arrays', () => {
      const inner = [2, [3]]
      const input = [1, inner]
      flattenDepth(input, Infinity)
      expect(input).toEqual([1, [2, [3]]])
      expect(input[1]).toBe(inner)
    })

    it('throws TypeError for non-array input', () => {
      expect(() => flattenDepth('nope')).toThrow(TypeError)
      expect(() => flattenDepth(new Set([1]))).toThrow(TypeError)
    })
  })

  describe('groupBy', () => {
    it('groups NaN keys together (SameValueZero)', () => {
      const grouped = groupBy([1, 'x', 2], (v) => (typeof v === 'number' ? NaN : 'str'))
      expect(grouped.size).toBe(2)
      expect(grouped.get(NaN)).toEqual([1, 2])
      expect(grouped.get('str')).toEqual(['x'])
    })

    it('distinguishes object keys by reference identity', () => {
      const keyA = { id: 1 }
      const keyB = { id: 1 } // structurally equal, different identity
      const grouped = groupBy(['a', 'b', 'c'], (v) => (v === 'b' ? keyB : keyA))
      expect(grouped.size).toBe(2)
      expect(grouped.get(keyA)).toEqual(['a', 'c'])
      expect(grouped.get(keyB)).toEqual(['b'])
    })

    it('skips sparse-array holes: keyFn never sees them', () => {
      const keyFn = vi.fn((v) => v)
      // eslint-disable-next-line no-sparse-arrays
      const grouped = groupBy([1, , 1], keyFn)
      expect(keyFn).toHaveBeenCalledTimes(2)
      expect(grouped.get(1)).toEqual([1, 1])
    })

    it('returns an empty Map for empty input', () => {
      const grouped = groupBy([], (x) => x)
      expect(grouped).toBeInstanceOf(Map)
      expect(grouped.size).toBe(0)
    })
  })

  describe('uniqueBy', () => {
    it('dedupes NaN keys (SameValueZero) and calls keyFn exactly once per item', () => {
      const keyFn = vi.fn((v) => v)
      expect(uniqueBy([NaN, 1, NaN], keyFn)).toEqual([NaN, 1])
      expect(keyFn).toHaveBeenCalledTimes(3)
    })

    it('does not mutate the input', () => {
      const input = [3, 1, 3]
      uniqueBy(input, (x) => x)
      expect(input).toEqual([3, 1, 3])
    })
  })

  describe('chunk', () => {
    it('returns one short chunk when size exceeds the input, and [] for empty input', () => {
      expect(chunk([1, 2], 10)).toEqual([[1, 2]])
      expect(chunk([], 3)).toEqual([])
    })

    it('throws RangeError for zero, negative, fractional, and NaN sizes', () => {
      expect(() => chunk([1], 0)).toThrow(RangeError)
      expect(() => chunk([1], -2)).toThrow(RangeError)
      expect(() => chunk([1], 1.5)).toThrow(RangeError)
      expect(() => chunk([1], NaN)).toThrow(RangeError)
    })

    it('works on a generator source, and validates size before consuming it', () => {
      let pulls = 0
      function* letters() {
        for (const value of ['a', 'b', 'c']) {
          pulls++
          yield value
        }
      }
      expect(chunk(letters(), 2)).toEqual([['a', 'b'], ['c']])
      pulls = 0
      expect(() => chunk(letters(), 0)).toThrow(RangeError)
      expect(pulls).toBe(0) // invalid size must throw before pulling anything
    })
  })
})
