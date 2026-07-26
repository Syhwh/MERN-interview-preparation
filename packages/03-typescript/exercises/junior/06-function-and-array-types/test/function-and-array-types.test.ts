import { describe, expect, it } from 'vitest'
import {
  loadSelectedImplementation,
  unsafeTypeConstructs,
} from '#source-policy'
import { minMax, sortWith, transform } from '#ex/junior/06-function-and-array-types'

describe('function-and-array source policy', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('uses no any anywhere in the exercise implementation', () => {
    expect(
      unsafeTypeConstructs(sourceFile),
      '06-function-and-array-types forbids any across the selected implementation',
    ).not.toContain('any')
  })
})

describe('transform — a map-like over arrays', () => {
  it('maps numbers to their doubles', () => {
    expect(transform([1, 2, 3], (n) => n * 2)).toEqual([2, 4, 6])
  })

  it('maps to a different element type (number -> string)', () => {
    expect(transform([1, 2], (n) => `#${n}`)).toEqual(['#1', '#2'])
  })

  it('returns an empty array for an empty input', () => {
    expect(transform([], (n) => n)).toEqual([])
  })

  it('returns a new array (does not reuse the input)', () => {
    const input = [1, 2, 3]
    const output = transform(input, (n) => n)
    expect(output).not.toBe(input)
    expect(output).toEqual([1, 2, 3])
  })
})

describe('sortWith — sorts via a Comparator', () => {
  it('sorts numbers ascending', () => {
    expect(sortWith([3, 1, 2], (a, b) => a - b)).toEqual([1, 2, 3])
  })

  it('sorts numbers descending', () => {
    expect(sortWith([3, 1, 2], (a, b) => b - a)).toEqual([3, 2, 1])
  })

  it('sorts strings by length', () => {
    expect(sortWith(['ccc', 'a', 'bb'], (a, b) => a.length - b.length)).toEqual(['a', 'bb', 'ccc'])
  })

  it('returns a new array and leaves the input untouched', () => {
    const input = [3, 1, 2]
    const sorted = sortWith(input, (a, b) => a - b)
    expect(sorted).not.toBe(input)
    expect(input).toEqual([3, 1, 2])
  })
})

describe('minMax — returns a [min, max] tuple', () => {
  it('finds the smallest and largest', () => {
    expect(minMax([3, 1, 4, 1, 5, 9, 2])).toEqual([1, 9])
  })

  it('handles negatives', () => {
    expect(minMax([-5, -1, -10])).toEqual([-10, -1])
  })

  it('returns [x, x] for a single element', () => {
    expect(minMax([7])).toEqual([7, 7])
  })

  it('throws a RangeError on an empty array', () => {
    expect(() => minMax([])).toThrow(RangeError)
  })
})
