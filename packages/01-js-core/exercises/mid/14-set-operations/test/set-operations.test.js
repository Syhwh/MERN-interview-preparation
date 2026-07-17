import { describe, expect, it } from 'vitest'
import {
  dedupe,
  difference,
  intersection,
  isSubset,
  symmetricDifference,
  union,
} from '../src/index.js'

describe('set-operations — normal cases', () => {
  it('union combines and de-duplicates, order preserved', () => {
    expect(union([1, 2, 2], [2, 3])).toEqual([1, 2, 3])
  })

  it('intersection keeps shared elements in a-order', () => {
    expect(intersection([1, 2, 3], [2, 3, 4])).toEqual([2, 3])
  })

  it('difference keeps a-only elements', () => {
    expect(difference([1, 2, 3], [2])).toEqual([1, 3])
  })

  it('symmetricDifference is a-only then b-only', () => {
    expect(symmetricDifference([1, 2, 3], [3, 4, 5])).toEqual([1, 2, 4, 5])
  })

  it('isSubset reports containment', () => {
    expect(isSubset([1, 2], [1, 2, 3])).toBe(true)
    expect(isSubset([1, 4], [1, 2, 3])).toBe(false)
  })

  it('dedupe removes duplicates, first-seen order', () => {
    expect(dedupe([3, 1, 3, 2, 1])).toEqual([3, 1, 2])
  })

  it('accepts Sets and arrays interchangeably', () => {
    expect(union([1, 2], new Set([2, 3]))).toEqual([1, 2, 3])
    expect(intersection(new Set([1, 2, 3]), [2])).toEqual([2])
    expect(isSubset(new Set([1]), [1, 2])).toBe(true)
  })
})

describe('set-operations — edge cases', () => {
  it('handles empty inputs', () => {
    expect(union([], [])).toEqual([])
    expect(intersection([], [1, 2])).toEqual([])
    expect(difference([], [1])).toEqual([])
    expect(symmetricDifference([], [])).toEqual([])
    expect(dedupe([])).toEqual([])
  })

  it('isSubset of the empty set is always true', () => {
    expect(isSubset([], [1, 2, 3])).toBe(true)
    expect(isSubset([], [])).toBe(true)
  })

  it('dedupe treats NaN as equal to NaN (SameValueZero)', () => {
    const result = dedupe([1, NaN, NaN, 1])
    expect(result).toEqual([1, NaN])
  })

  it('treats +0 and -0 as the same member', () => {
    expect(dedupe([0, -0]).length).toBe(1)
    expect(union([0], [-0])).toEqual([0])
  })

  it('keeps distinct objects distinct (reference identity)', () => {
    const a = { v: 1 }
    const b = { v: 1 }
    expect(dedupe([a, b, a])).toEqual([a, b])
    expect(intersection([a, b], [a])).toEqual([a])
    expect(difference([a, b], [a])).toEqual([b])
  })

  it('de-duplicates within intersection and difference results', () => {
    expect(intersection([2, 2, 3], [2, 3])).toEqual([2, 3])
    expect(difference([1, 1, 4], [4])).toEqual([1])
  })
})
