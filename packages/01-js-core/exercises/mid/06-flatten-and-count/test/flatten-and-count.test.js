import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import {
  countOccurrences,
  deepFlatten,
  flattenOnce,
  sumNested,
} from '../src/index.js'

describe('flattenOnce', () => {
  describe('correctness', () => {
    it('removes exactly one level of nesting', () => {
      expect(flattenOnce([1, [2, 3], [[4]]])).toEqual([1, 2, 3, [4]])
    })
    it('keeps non-array elements as-is', () => {
      expect(flattenOnce(['a', ['b', 'c'], 'd'])).toEqual(['a', 'b', 'c', 'd'])
    })
    it('leaves deeper arrays intact (does NOT recurse)', () => {
      expect(flattenOnce([1, [2, [3, [4]]]])).toEqual([1, 2, [3, [4]]])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array flattens to empty', () => {
      expect(flattenOnce([])).toEqual([])
    })
    it('an array of only sub-arrays merges them one level', () => {
      expect(flattenOnce([[1], [2], [3]])).toEqual([1, 2, 3])
    })
    it('drops holes (Array.prototype.flat semantics)', () => {
      // eslint-disable-next-line no-sparse-arrays
      expect(flattenOnce([1, , 3])).toEqual([1, 3])
      // Holes inside a child array are also removed when that array is flattened.
      // eslint-disable-next-line no-sparse-arrays
      expect(flattenOnce([[1, , 3]])).toEqual([1, 3])
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, [2, 3], 4])
      expect(flattenOnce(input)).toEqual([1, 2, 3, 4])
    })
    it('returns a new array (not the same reference)', () => {
      const input = [1, 2, 3]
      expect(flattenOnce(input)).not.toBe(input)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(flattenOnce, [1, [2, 3], [[4]]])
    })
  })
})

describe('deepFlatten', () => {
  describe('correctness', () => {
    it('removes all nesting from a shallow structure', () => {
      expect(deepFlatten([1, [2, [3, [4]]]])).toEqual([1, 2, 3, 4])
    })
    it('descends through many levels (not just flat(1))', () => {
      expect(deepFlatten([1, [2, [3, [4, [5, [6]]]]]])).toEqual([
        1, 2, 3, 4, 5, 6,
      ])
    })
    it('preserves left-to-right order', () => {
      expect(deepFlatten([[1, 2], [[3], 4], 5])).toEqual([1, 2, 3, 4, 5])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty and nested-empty arrays flatten to empty', () => {
      expect(deepFlatten([])).toEqual([])
      expect(deepFlatten([[], [[]]])).toEqual([])
    })
    it('keeps non-array leaves verbatim, including mixed types', () => {
      expect(deepFlatten([1, 'a', [true, [null]], { n: 9 }])).toEqual([
        1,
        'a',
        true,
        null,
        { n: 9 },
      ])
    })
    it('treats a plain object as a leaf (does NOT recurse into it)', () => {
      const obj = { children: [1, 2] }
      const result = deepFlatten([obj, [3]])
      expect(result).toEqual([obj, 3])
      expect(result[0]).toBe(obj)
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, [2, [3]], 4])
      expect(deepFlatten(input)).toEqual([1, 2, 3, 4])
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(deepFlatten, [1, [2, [3, [4]]]])
    })
  })
})

describe('countOccurrences', () => {
  describe('correctness', () => {
    it('tallies distinct values into a Map', () => {
      const counts = countOccurrences(['a', 'b', 'a'])
      expect(counts).toBeInstanceOf(Map)
      expect(counts.get('a')).toBe(2)
      expect(counts.get('b')).toBe(1)
    })
    it('preserves first-seen insertion order of keys', () => {
      const counts = countOccurrences(['c', 'a', 'b', 'a'])
      expect([...counts.keys()]).toEqual(['c', 'a', 'b'])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array yields an empty Map', () => {
      expect(countOccurrences([])).toEqual(new Map())
    })
    it('keeps numbers and their string forms distinct (no coercion)', () => {
      const counts = countOccurrences([1, '1', 1])
      expect(counts.get(1)).toBe(2)
      expect(counts.get('1')).toBe(1)
      expect(counts.size).toBe(2)
    })
    it('collapses every NaN into one entry (SameValueZero)', () => {
      const counts = countOccurrences([Number.NaN, Number.NaN, Number.NaN, 1])
      expect(counts.get(Number.NaN)).toBe(3)
      expect(counts.size).toBe(2)
    })
    it('treats +0 and -0 as the same key (SameValueZero)', () => {
      const counts = countOccurrences([0, -0, 0])
      expect(counts.get(0)).toBe(3)
      expect(counts.size).toBe(1)
    })
    it('keys objects by reference identity, not by content', () => {
      const a = {}
      const b = {}
      const counts = countOccurrences([a, a, b])
      expect(counts.get(a)).toBe(2)
      expect(counts.get(b)).toBe(1)
      expect(counts.size).toBe(2)
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze(['a', 'b', 'a'])
      expect(countOccurrences(input).get('a')).toBe(2)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(countOccurrences, ['a', 'b', 'a', 'c', 'a'])
    })
  })
})

describe('sumNested', () => {
  describe('correctness', () => {
    it('adds every number found at any depth', () => {
      expect(sumNested([1, [2, [3]], 4])).toBe(10)
    })
    it('sums decimals and negatives', () => {
      expect(sumNested([1.5, [2.5, [-4]], -6])).toBe(-6)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array sums to 0', () => {
      expect(sumNested([])).toBe(0)
      expect(sumNested([[], [[]]])).toBe(0)
    })
    it('ignores non-number values (strings, booleans, null, objects)', () => {
      expect(sumNested([1, [2, 'x', [3]], null, true, { n: 9 }])).toBe(6)
    })
    it('ignores NaN inputs so they do not poison an otherwise numeric total', () => {
      const total = sumNested([1, [Number.NaN, 'nope'], 2])
      expect(total).toBe(3)
      expect(Number.isNaN(total)).toBe(false)
    })
    it('does NOT coerce numeric strings', () => {
      expect(sumNested(['1', [2], '3'])).toBe(2)
    })
    it('skips array holes (a hole is not a number)', () => {
      // eslint-disable-next-line no-sparse-arrays
      expect(sumNested([1, , [2, , 3]])).toBe(6)
    })
    it('includes Infinity — it is a number, unlike NaN (defined behavior)', () => {
      expect(sumNested([Number.POSITIVE_INFINITY, 1])).toBe(
        Number.POSITIVE_INFINITY,
      )
      expect(sumNested([Number.NEGATIVE_INFINITY, 1])).toBe(
        Number.NEGATIVE_INFINITY,
      )
    })
    it('follows standard arithmetic when opposing infinities produce NaN', () => {
      expect(
        sumNested([Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]),
      ).toBeNaN()
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, [2, [3]], 4])
      expect(sumNested(input)).toBe(10)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(sumNested, [1, [2, 'x', [3]], 4])
    })
  })
})

describe('recursion hazards (cross-cutting — pinned)', () => {
  describe('circular references throw instead of exhausting the stack', () => {
    // "Maximum call stack size exceeded" tells a caller nothing about WHICH input was
    // bad. A named TypeError points straight at the data.
    it('deepFlatten rejects a self-referencing array', () => {
      const cyclic = [1, 2]
      cyclic.push(cyclic)
      expect(() => deepFlatten(cyclic)).toThrow(TypeError)
      expect(() => deepFlatten(cyclic)).toThrow(/circular/i)
    })
    it('sumNested rejects a self-referencing array', () => {
      const cyclic = [1, 2]
      cyclic.push(cyclic)
      expect(() => sumNested(cyclic)).toThrow(TypeError)
      expect(() => sumNested(cyclic)).toThrow(/circular/i)
    })
    it('rejects an indirect cycle (a -> b -> a), not just a direct self-reference', () => {
      const a = [1]
      const b = [2, a]
      a.push(b)
      expect(() => deepFlatten(a)).toThrow(TypeError)
      expect(() => sumNested(a)).toThrow(TypeError)
    })
    it('the SAME array appearing twice as a sibling is not a cycle', () => {
      // Detection must track the current path, not every array ever seen — otherwise
      // legitimate shared references are misreported.
      const shared = [1, 2]
      expect(deepFlatten([shared, shared])).toEqual([1, 2, 1, 2])
      expect(sumNested([shared, shared])).toBe(6)
    })
  })

  describe('large inputs', () => {
    it('deepFlatten handles a sub-array larger than the argument-spread limit', () => {
      // `result.push(...deepFlatten(item))` passes every element as a separate argument
      // and blows up past ~125k — reported as "Maximum call stack size exceeded" even
      // though the nesting is only one level deep.
      const big = Array.from({ length: 200_000 }, (_, i) => i)
      const out = deepFlatten([big])
      expect(out).toHaveLength(200_000)
      expect(out[199_999]).toBe(199_999)
    })
    it('sumNested totals a large flat sub-array', () => {
      const big = Array.from({ length: 200_000 }, () => 1)
      expect(sumNested([big])).toBe(200_000)
    })
  })
})
