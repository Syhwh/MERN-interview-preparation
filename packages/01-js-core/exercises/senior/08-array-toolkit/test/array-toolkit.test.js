import { describe, expect, it, vi } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { chunk, flattenDepth, groupBy, uniqueBy } from '../src/index.js'

// ---------------------------------------------------------------------------
// flattenDepth
// ---------------------------------------------------------------------------

describe('flattenDepth', () => {
  describe('correctness', () => {
    it('flattens one level by default', () => {
      expect(flattenDepth([1, [2, 3], [4, [5]]])).toEqual([1, 2, 3, 4, [5]])
    })

    it('flattens to the requested depth', () => {
      const nested = [1, [2, [3, [4, [5]]]]]
      expect(flattenDepth(nested, 1)).toEqual([1, 2, [3, [4, [5]]]])
      expect(flattenDepth(nested, 2)).toEqual([1, 2, 3, [4, [5]]])
      expect(flattenDepth(nested, 3)).toEqual([1, 2, 3, 4, [5]])
    })

    it('depth Infinity fully flattens', () => {
      expect(flattenDepth([1, [2, [3, [4, [5]]]]], Infinity)).toEqual([
        1, 2, 3, 4, 5,
      ])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('depth 0 returns a fresh, dense shallow copy (native flat(0) semantics)', () => {
      const inner = [2]
      const input = [1, inner]
      const result = flattenDepth(input, 0)
      expect(result).toEqual([1, inner])
      expect(result).not.toBe(input)
      expect(result[1]).toBe(inner) // shallow: nested arrays shared by reference
    })

    it('drops sparse holes even at depth 0', () => {
      // eslint-disable-next-line no-sparse-arrays
      expect(flattenDepth([1, , 2], 0)).toEqual([1, 2])
    })

    it('skips sparse holes at every level (like native flat)', () => {
      // eslint-disable-next-line no-sparse-arrays
      expect(flattenDepth([1, , 2, [3, , 4]], 1)).toEqual([1, 2, 3, 4])
    })

    it('handles empty arrays and arrays of empty arrays at any depth', () => {
      expect(flattenDepth([])).toEqual([])
      expect(flattenDepth([[], [[]]], Infinity)).toEqual([])
    })

    it('flattens only arrays — Sets and strings inside pass through intact', () => {
      const set = new Set([1, 2])
      expect(flattenDepth([set, 'ab', [3]], 1)).toEqual([set, 'ab', 3])
    })

    it('does not explode strings into characters', () => {
      expect(flattenDepth(['ab', ['cd']], Infinity)).toEqual(['ab', 'cd'])
    })
  })

  describe('input validation', () => {
    it('throws TypeError for non-array input', () => {
      expect(() => flattenDepth('nope')).toThrow(TypeError)
      expect(() => flattenDepth(new Set([1]))).toThrow(TypeError)
      expect(() => flattenDepth(null)).toThrow(TypeError)
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate the input or its nested arrays (frozen input still flattens)', () => {
      const input = deepFreeze([1, [2, [3]], 4])
      expect(flattenDepth(input, Infinity)).toEqual([1, 2, 3, 4])
      expect(input).toEqual([1, [2, [3]], 4])
    })

    it('is deterministic across repeated calls', () => {
      expectDeterministic(flattenDepth, [1, [2, [3, [4]]]], Infinity)
    })
  })
})

// ---------------------------------------------------------------------------
// groupBy
// ---------------------------------------------------------------------------

describe('groupBy', () => {
  describe('correctness', () => {
    it('groups items into a Map by the derived key', () => {
      const people = [
        { name: 'Ada', role: 'eng' },
        { name: 'Grace', role: 'eng' },
        { name: 'Lin', role: 'design' },
      ]
      const byRole = groupBy(people, (p) => p.role)
      expect(byRole).toBeInstanceOf(Map)
      expect(byRole.get('eng')).toEqual([people[0], people[1]])
      expect(byRole.get('design')).toEqual([people[2]])
    })

    it('preserves first-seen key insertion order and encounter order within a group', () => {
      const grouped = groupBy([6, 1, 8, 3, 4], (n) => (n % 2 === 0 ? 'even' : 'odd'))
      expect([...grouped.keys()]).toEqual(['even', 'odd'])
      expect(grouped.get('even')).toEqual([6, 8, 4])
      expect(grouped.get('odd')).toEqual([1, 3])
    })

    it('returns an empty Map for empty input', () => {
      const grouped = groupBy([], (x) => x)
      expect(grouped).toBeInstanceOf(Map)
      expect(grouped.size).toBe(0)
    })
  })

  describe('SameValueZero key semantics', () => {
    it('groups NaN keys together (NaN equals NaN)', () => {
      const grouped = groupBy([1, 'x', 2], (v) => (typeof v === 'number' ? NaN : 'str'))
      expect(grouped.get(NaN)).toEqual([1, 2])
      expect(grouped.get('str')).toEqual(['x'])
    })

    it('treats -0 and +0 as the same key (SameValueZero)', () => {
      const grouped = groupBy(['a', 'b'], (v) => (v === 'a' ? 0 : -0))
      expect(grouped.size).toBe(1)
      expect([...grouped.values()][0]).toEqual(['a', 'b'])
    })

    it('distinguishes object keys by reference identity, not structure', () => {
      const keyA = { id: 1 }
      const keyB = { id: 1 } // structurally equal, different identity
      const grouped = groupBy(['a', 'b', 'c'], (v) => (v === 'b' ? keyB : keyA))
      expect(grouped.size).toBe(2)
      expect(grouped.get(keyA)).toEqual(['a', 'c'])
      expect(grouped.get(keyB)).toEqual(['b'])
    })

    it('does not coerce keys to strings: 1 and "1" are different groups', () => {
      // Catches the classic "used a plain object as a dictionary" bug, which
      // stringifies keys and collapses 1 with "1", true with "true", etc.
      const grouped = groupBy([1, '1', 1, '1'], (v) => v)
      expect(grouped.size).toBe(2)
      expect(grouped.get(1)).toEqual([1, 1])
      expect(grouped.get('1')).toEqual(['1', '1'])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('skips sparse-array holes: keyFn never sees them', () => {
      const keyFn = vi.fn((v) => v)
      // eslint-disable-next-line no-sparse-arrays
      const grouped = groupBy([1, , 1], keyFn)
      expect(keyFn).toHaveBeenCalledTimes(2)
      expect(grouped.get(1)).toEqual([1, 1])
    })

    it('works on any iterable, e.g. a Set', () => {
      const grouped = groupBy(new Set([1, 2, 3, 4]), (n) => n % 2)
      expect(grouped.get(1)).toEqual([1, 3])
      expect(grouped.get(0)).toEqual([2, 4])
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, 2, 3, 4])
      groupBy(input, (n) => n % 2)
      expect(input).toEqual([1, 2, 3, 4])
    })

    it('is deterministic across repeated calls', () => {
      expectDeterministic(groupBy, [1, 2, 3, 4, 5], (n) => n % 2)
    })
  })
})

// ---------------------------------------------------------------------------
// uniqueBy
// ---------------------------------------------------------------------------

describe('uniqueBy', () => {
  describe('correctness', () => {
    it('keeps the first occurrence per key', () => {
      const items = [
        { id: 1, v: 'first' },
        { id: 2, v: 'second' },
        { id: 1, v: 'dupe' },
      ]
      expect(uniqueBy(items, (x) => x.id)).toEqual([items[0], items[1]])
    })

    it('preserves encounter order of the survivors', () => {
      expect(uniqueBy([3, 1, 3, 2, 1], (x) => x)).toEqual([3, 1, 2])
    })
  })

  describe('SameValueZero key semantics', () => {
    it('dedupes NaN keys and calls keyFn exactly once per item', () => {
      const keyFn = vi.fn((v) => v)
      expect(uniqueBy([NaN, 1, NaN], keyFn)).toEqual([NaN, 1])
      expect(keyFn).toHaveBeenCalledTimes(3)
    })

    it('treats -0 and +0 as the same key', () => {
      expect(uniqueBy([0, -0, 5], (x) => x)).toEqual([0, 5])
    })

    it('does not coerce keys: 1 and "1" both survive', () => {
      expect(uniqueBy([1, '1', 1, '1'], (x) => x)).toEqual([1, '1'])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('skips sparse-array holes', () => {
      const keyFn = vi.fn((v) => v)
      // eslint-disable-next-line no-sparse-arrays
      expect(uniqueBy([1, , 1, 2], keyFn)).toEqual([1, 2])
      expect(keyFn).toHaveBeenCalledTimes(3)
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate the input', () => {
      const input = deepFreeze([3, 1, 3])
      uniqueBy(input, (x) => x)
      expect(input).toEqual([3, 1, 3])
    })

    it('is deterministic across repeated calls', () => {
      expectDeterministic(uniqueBy, [3, 1, 3, 2, 1], (x) => x)
    })
  })

  describe('complexity — O(n), no quadratic scans', () => {
    it('dedupes 100k distinct keys without going quadratic', () => {
      // An indexOf/find-based dedupe is O(n^2) (~1e10 ops here) and would time
      // out; a Set-based one is O(n). Also asserts one keyFn call per item.
      const N = 100_000
      const items = Array.from({ length: N }, (_, i) => i)
      const keyFn = vi.fn((x) => x)
      const result = uniqueBy(items, keyFn)
      expect(result).toHaveLength(N)
      expect(keyFn).toHaveBeenCalledTimes(N)
    })
  })
})

// ---------------------------------------------------------------------------
// chunk
// ---------------------------------------------------------------------------

describe('chunk', () => {
  describe('correctness', () => {
    it('splits into fixed-size chunks; the last chunk may be short', () => {
      expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
      expect(chunk([1, 2, 3, 4], 2)).toEqual([
        [1, 2],
        [3, 4],
      ])
    })

    it('size 1 yields one chunk per element', () => {
      expect(chunk([1, 2, 3], 1)).toEqual([[1], [2], [3]])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('returns one short chunk when size exceeds the input', () => {
      expect(chunk([1, 2], 10)).toEqual([[1, 2]])
    })

    it('returns [] for empty input', () => {
      expect(chunk([], 3)).toEqual([])
    })

    it('consumes any iterable (Set, generator) via the iteration protocol', () => {
      expect(chunk(new Set([1, 2, 3]), 2)).toEqual([[1, 2], [3]])
      function* gen() {
        yield 'a'
        yield 'b'
        yield 'c'
      }
      expect(chunk(gen(), 2)).toEqual([['a', 'b'], ['c']])
    })
  })

  describe('input validation (before consuming the source)', () => {
    it('throws RangeError for zero, negative, fractional, and NaN sizes', () => {
      expect(() => chunk([1], 0)).toThrow(RangeError)
      expect(() => chunk([1], -2)).toThrow(RangeError)
      expect(() => chunk([1], 1.5)).toThrow(RangeError)
      expect(() => chunk([1], Number.NaN)).toThrow(RangeError)
    })

    it('validates size BEFORE pulling anything from a generator', () => {
      let pulls = 0
      function* letters() {
        for (const value of ['a', 'b', 'c']) {
          pulls++
          yield value
        }
      }
      expect(() => chunk(letters(), 0)).toThrow(RangeError)
      expect(pulls).toBe(0) // consuming then throwing would be an unrecoverable side effect
    })
  })

  describe('purity & complexity', () => {
    it('does not mutate a frozen array source', () => {
      const input = deepFreeze([1, 2, 3, 4, 5])
      chunk(input, 2)
      expect(input).toEqual([1, 2, 3, 4, 5])
    })

    it('chunks a large source in a single O(n) pass', () => {
      const N = 100_000
      const result = chunk(
        (function* () {
          for (let i = 0; i < N; i++) yield i
        })(),
        1000,
      )
      expect(result).toHaveLength(N / 1000)
      expect(result[0]).toHaveLength(1000)
      expect(result.at(-1).at(-1)).toBe(N - 1)
    })
  })
})
