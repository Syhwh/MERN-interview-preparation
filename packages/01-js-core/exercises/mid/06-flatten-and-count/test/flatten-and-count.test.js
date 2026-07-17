import { describe, expect, it } from 'vitest'
import { countOccurrences, deepFlatten, flattenOnce, sumNested } from '../src/index.js'

describe('flatten-and-count — normal cases', () => {
  it('flattenOnce removes exactly one level of nesting', () => {
    expect(flattenOnce([1, [2, 3], [[4]]])).toEqual([1, 2, 3, [4]])
  })

  it('flattenOnce keeps non-array elements as-is', () => {
    expect(flattenOnce(['a', ['b', 'c'], 'd'])).toEqual(['a', 'b', 'c', 'd'])
  })

  it('deepFlatten removes all nesting', () => {
    expect(deepFlatten([1, [2, [3, [4]]]])).toEqual([1, 2, 3, 4])
  })

  it('countOccurrences tallies distinct values', () => {
    const counts = countOccurrences(['a', 'b', 'a'])
    expect(counts).toBeInstanceOf(Map)
    expect(counts.get('a')).toBe(2)
    expect(counts.get('b')).toBe(1)
  })

  it('countOccurrences keeps numbers and strings distinct', () => {
    const counts = countOccurrences([1, '1', 1])
    expect(counts.get(1)).toBe(2)
    expect(counts.get('1')).toBe(1)
  })

  it('sumNested adds every number found', () => {
    expect(sumNested([1, [2, [3]], 4])).toBe(10)
  })
})

describe('flatten-and-count — edge cases', () => {
  it('handles empty arrays', () => {
    expect(flattenOnce([])).toEqual([])
    expect(deepFlatten([])).toEqual([])
    expect(countOccurrences([])).toEqual(new Map())
    expect(sumNested([])).toBe(0)
  })

  it('deepFlatten descends through deep nesting', () => {
    expect(deepFlatten([1, [2, [3, [4, [5, [6]]]]]])).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('countOccurrences collapses NaN into a single entry (SameValueZero)', () => {
    const counts = countOccurrences([NaN, NaN, NaN, 1])
    expect(counts.get(NaN)).toBe(3)
    expect(counts.size).toBe(2)
  })

  it('countOccurrences treats +0 and -0 as the same key', () => {
    const counts = countOccurrences([0, -0, 0])
    expect(counts.get(0)).toBe(3)
    expect(counts.size).toBe(1)
  })

  it('sumNested ignores non-number values', () => {
    expect(sumNested([1, [2, 'x', [3]], null, true, { n: 9 }])).toBe(6)
  })

  it('sumNested ignores NaN so the total is never NaN', () => {
    const total = sumNested([1, [NaN, 'nope'], 2])
    expect(total).toBe(3)
    expect(Number.isNaN(total)).toBe(false)
  })
})
