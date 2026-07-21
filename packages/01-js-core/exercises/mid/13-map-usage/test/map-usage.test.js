import { describe, expect, it, vi } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import {
  groupByToMap,
  invertMap,
  mergeMaps,
  wordFrequency,
} from '../src/index.js'

describe('wordFrequency', () => {
  describe('correctness', () => {
    it('counts words case-insensitively', () => {
      const freq = wordFrequency('The cat the CAT sat')
      expect(freq).toBeInstanceOf(Map)
      expect(freq.get('the')).toBe(2)
      expect(freq.get('cat')).toBe(2)
      expect(freq.get('sat')).toBe(1)
      expect(freq.size).toBe(3)
    })

    it('preserves first-seen key order', () => {
      const freq = wordFrequency('banana apple banana cherry apple')
      expect([...freq.keys()]).toEqual(['banana', 'apple', 'cherry'])
    })

    it('tokenizes across arbitrary punctuation and whitespace', () => {
      const freq = wordFrequency("it's a test... it's  only\na\ttest")
      // apostrophe splits "it's" into "it" + "s"
      expect([...freq.keys()]).toEqual(['it', 's', 'a', 'test', 'only'])
      expect(freq.get('it')).toBe(2)
      expect(freq.get('test')).toBe(2)
      expect(freq.get('a')).toBe(2)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty text yields an empty Map', () => {
      const freq = wordFrequency('')
      expect(freq).toBeInstanceOf(Map)
      expect(freq.size).toBe(0)
    })

    it('text with no word characters yields an empty Map', () => {
      expect(wordFrequency('   .,!?  ').size).toBe(0)
    })

    it('digits are word characters; alphanumerics stay one token', () => {
      const freq = wordFrequency('abc123 ABC123 42 42')
      expect(freq.get('abc123')).toBe(2)
      expect(freq.get('42')).toBe(2)
    })

    it('non-ASCII letters act as separators (only [a-z0-9] match)', () => {
      // "café" lowercases fine but "é" is outside [a-z0-9], so it breaks the run.
      const freq = wordFrequency('over the café bar')
      expect([...freq.keys()]).toEqual(['over', 'the', 'caf', 'bar'])
      expect(freq.has('café')).toBe(false)
    })
  })

  describe('anti-pattern trap: real Map, not a plain object', () => {
    it('counts prototype-name words without corruption', () => {
      // A plain-object accumulator seeds `counts['constructor']` with the inherited
      // Function, so `(counts[w] ?? 0) + 1` yields NaN; a Map keys it cleanly.
      const freq = wordFrequency('constructor constructor tostring valueof')
      expect(freq).toBeInstanceOf(Map)
      expect(freq.get('constructor')).toBe(2)
      expect(freq.get('tostring')).toBe(1)
      expect(freq.get('valueof')).toBe(1)
      expect(freq.size).toBe(3)
    })
  })

  describe('purity & determinism', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(wordFrequency, 'a b a c b a')
    })
  })
})

describe('groupByToMap', () => {
  describe('correctness', () => {
    it('groups by keyFn, preserving key and element order', () => {
      const groups = groupByToMap([1, 2, 3, 4, 5], (n) =>
        n % 2 === 0 ? 'even' : 'odd',
      )
      expect(groups).toBeInstanceOf(Map)
      expect([...groups.keys()]).toEqual(['odd', 'even'])
      expect(groups.get('odd')).toEqual([1, 3, 5])
      expect(groups.get('even')).toEqual([2, 4])
    })

    it('a single group collects every element in order', () => {
      const groups = groupByToMap(['a', 'b', 'c'], () => 'all')
      expect([...groups.keys()]).toEqual(['all'])
      expect(groups.get('all')).toEqual(['a', 'b', 'c'])
    })
  })

  describe('defined behavior for tricky keys', () => {
    it('empty input yields an empty Map', () => {
      expect(groupByToMap([], (x) => x).size).toBe(0)
    })

    it('supports number keys without stringifying', () => {
      const groups = groupByToMap([1.1, 1.9, 2.2, 2.8], (n) => Math.floor(n))
      expect(groups.get(1)).toEqual([1.1, 1.9])
      expect(groups.get(2)).toEqual([2.2, 2.8])
      expect(groups.has('1')).toBe(false)
    })

    it('supports object keys by identity', () => {
      const groupA = { id: 'a' }
      const groupB = { id: 'b' }
      const items = [
        { g: groupA, n: 1 },
        { g: groupB, n: 2 },
        { g: groupA, n: 3 },
      ]
      const grouped = groupByToMap(items, (item) => item.g)
      expect(grouped.get(groupA).map((i) => i.n)).toEqual([1, 3])
      expect(grouped.get(groupB).map((i) => i.n)).toEqual([2])
    })

    it('collapses NaN keys together (SameValueZero)', () => {
      const groups = groupByToMap([1, 2, 3], () => Number.NaN)
      expect(groups.size).toBe(1)
      expect(groups.get(Number.NaN)).toEqual([1, 2, 3])
    })

    it('treats +0 and -0 as the same key (SameValueZero)', () => {
      const groups = groupByToMap([1, 2], (n) => (n === 1 ? +0 : -0))
      expect(groups.size).toBe(1)
      expect(groups.get(0)).toEqual([1, 2])
    })

    it('calls keyFn exactly once per element', () => {
      const keyFn = vi.fn((n) => n % 2)
      groupByToMap([1, 2, 3, 4], keyFn)
      expect(keyFn).toHaveBeenCalledTimes(4)
    })
  })

  describe('purity', () => {
    it('does not mutate the input array (frozen input still groups)', () => {
      const input = deepFreeze([1, 2, 3, 4])
      const groups = groupByToMap(input, (n) => (n % 2 === 0 ? 'even' : 'odd'))
      expect(groups.get('odd')).toEqual([1, 3])
      expect(input).toEqual([1, 2, 3, 4])
    })

    it('returns fresh bucket arrays, not aliases of the input', () => {
      const input = [10, 20]
      const groups = groupByToMap(input, () => 'k')
      const bucket = groups.get('k')
      expect(bucket).not.toBe(input)
      bucket.push(999)
      expect(input).toEqual([10, 20])
    })
  })
})

describe('invertMap', () => {
  describe('correctness', () => {
    it('swaps keys and values into a new Map', () => {
      const inverted = invertMap(
        new Map([
          ['a', 1],
          ['b', 2],
        ]),
      )
      expect(inverted).toBeInstanceOf(Map)
      expect(inverted.get(1)).toBe('a')
      expect(inverted.get(2)).toBe('b')
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty map inverts to empty', () => {
      expect(invertMap(new Map()).size).toBe(0)
    })

    it('last key wins for duplicate values (documented tie-break)', () => {
      const inverted = invertMap(
        new Map([
          ['a', 1],
          ['b', 1],
          ['c', 1],
        ]),
      )
      expect(inverted.get(1)).toBe('c')
      expect(inverted.size).toBe(1)
    })

    it('overwriting a duplicate value does not reorder its first-seen position', () => {
      const inverted = invertMap(
        new Map([
          ['a', 1],
          ['b', 2],
          ['c', 1],
        ]),
      )
      expect([...inverted.entries()]).toEqual([
        [1, 'c'],
        [2, 'b'],
      ])
    })

    it('object values become keys by identity, primitives are not stringified', () => {
      const valObj = { tag: 'x' }
      const inverted = invertMap(
        new Map([
          ['k1', valObj],
          ['k2', 7],
        ]),
      )
      expect(inverted.get(valObj)).toBe('k1')
      expect(inverted.get(7)).toBe('k2')
      expect(inverted.has('7')).toBe(false)
    })
  })

  describe('purity', () => {
    it('does not mutate the source map', () => {
      const source = new Map([
        ['a', 1],
        ['b', 2],
      ])
      invertMap(source)
      expect([...source.entries()]).toEqual([
        ['a', 1],
        ['b', 2],
      ])
    })
  })
})

describe('mergeMaps', () => {
  describe('correctness', () => {
    it('combines maps with a later map winning on collisions', () => {
      const merged = mergeMaps(
        new Map([['a', 1]]),
        new Map([
          ['a', 9],
          ['b', 2],
        ]),
      )
      expect(merged.get('a')).toBe(9)
      expect(merged.get('b')).toBe(2)
      expect(merged.size).toBe(2)
    })

    it('merges three maps left-to-right', () => {
      const merged = mergeMaps(
        new Map([['x', 1]]),
        new Map([['x', 2]]),
        new Map([
          ['x', 3],
          ['y', 4],
        ]),
      )
      expect(merged.get('x')).toBe(3)
      expect(merged.get('y')).toBe(4)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('zero maps yields an empty Map', () => {
      const merged = mergeMaps()
      expect(merged).toBeInstanceOf(Map)
      expect(merged.size).toBe(0)
    })

    it('a colliding key keeps its first-seen position', () => {
      const merged = mergeMaps(
        new Map([
          ['a', 1],
          ['b', 2],
        ]),
        new Map([['a', 99]]),
      )
      expect([...merged.keys()]).toEqual(['a', 'b'])
      expect(merged.get('a')).toBe(99)
    })

    it('preserves number and object keys across maps', () => {
      const key = { id: 1 }
      const merged = mergeMaps(new Map([[1, 'a']]), new Map([[key, 'b']]))
      expect(merged.get(1)).toBe('a')
      expect(merged.get(key)).toBe('b')
      expect(merged.has('1')).toBe(false)
    })

    it('uses SameValueZero and object identity for collisions', () => {
      const shared = { id: 'shared' }
      const distinct = { id: 'shared' }
      const merged = mergeMaps(
        new Map([
          [Number.NaN, 'first-nan'],
          [+0, 'first-zero'],
          [shared, 'first-object'],
        ]),
        new Map([
          [Number.NaN, 'last-nan'],
          [-0, 'last-zero'],
          [shared, 'last-object'],
          [distinct, 'distinct-object'],
        ]),
      )
      expect([...merged.keys()]).toEqual([Number.NaN, 0, shared, distinct])
      expect(merged.get(Number.NaN)).toBe('last-nan')
      expect(merged.get(0)).toBe('last-zero')
      expect(merged.get(shared)).toBe('last-object')
      expect(merged.get(distinct)).toBe('distinct-object')
    })
  })

  describe('purity', () => {
    it('returns a new Map and does not mutate its inputs', () => {
      const first = new Map([['a', 1]])
      const second = new Map([['a', 2]])
      const merged = mergeMaps(first, second)
      expect(merged).not.toBe(first)
      expect(merged).not.toBe(second)
      merged.set('a', 100)
      expect(first.get('a')).toBe(1)
      expect(second.get('a')).toBe(2)
    })
  })
})
