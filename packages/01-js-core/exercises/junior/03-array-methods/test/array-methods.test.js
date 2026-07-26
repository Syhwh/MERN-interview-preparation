import { describe, expect, it } from 'vitest'
import {
  directlyReturnsParameterMethod,
  findFunction,
  hasLoopStatement,
  loadSelectedImplementation,
} from '#source-policy'
import { doubled, evens, firstMatching, sumOf } from '../src/index.js'

describe('doubled', () => {
  it('doubles every number', () => {
    expect(doubled([1, 2, 3])).toEqual([2, 4, 6])
  })
  it('works for several representative inputs (not one lucky case)', () => {
    expect(doubled([0, 5, 10])).toEqual([0, 10, 20])
    expect(doubled([-1, -2, 3])).toEqual([-2, -4, 6])
    expect(doubled([1.5])).toEqual([3])
  })
  it('returns an empty array for an empty input', () => {
    const input = []
    const result = doubled(input)
    expect(result).toEqual([])
    expect(result).not.toBe(input)
  })
  it('does not mutate the input array', () => {
    // map/filter/reduce return new values, so the source stays put. A loop that pushed
    // into the same array (or edited it) would fail here.
    const input = [1, 2, 3]
    doubled(input)
    expect(input).toEqual([1, 2, 3])
  })
})

describe('evens', () => {
  it('keeps only the even numbers, in order', () => {
    expect(evens([1, 2, 3, 4, 5, 6])).toEqual([2, 4, 6])
  })
  it('treats 0 as even and handles negatives', () => {
    expect(evens([0, -2, -3, 7, 8])).toEqual([0, -2, 8])
  })
  it('returns an empty array when nothing is even', () => {
    expect(evens([1, 3, 5])).toEqual([])
  })
  it('returns a fresh array when every element is already even', () => {
    const input = [2, 4, 6]
    const result = evens(input)
    expect(result).toEqual(input)
    expect(result).not.toBe(input)
  })
  it('does not mutate the input array', () => {
    const input = [1, 2, 3, 4]
    evens(input)
    expect(input).toEqual([1, 2, 3, 4])
  })
})

describe('sumOf', () => {
  it('adds up all the numbers', () => {
    expect(sumOf([1, 2, 3, 4])).toBe(10)
  })
  it('works for several representative inputs', () => {
    expect(sumOf([10, 20, 30])).toBe(60)
    expect(sumOf([-1, -2, -3])).toBe(-6)
    expect(sumOf([1.5, 2.5])).toBe(4)
  })
  it('returns 0 for an empty array', () => {
    expect(sumOf([])).toBe(0)
  })
  it('does not mutate the input array', () => {
    const input = [1, 2, 3]
    sumOf(input)
    expect(input).toEqual([1, 2, 3])
  })
})

describe('firstMatching', () => {
  it('returns the first element that matches the predicate', () => {
    expect(firstMatching([1, 2, 3, 4], (n) => n > 2)).toBe(3)
  })
  it('stops calling the predicate after the first match', () => {
    const visited = []
    const result = firstMatching([1, 2, 3, 4], (n) => {
      visited.push(n)
      return n === 2
    })

    expect(result).toBe(2)
    expect(visited).toEqual([1, 2])
  })
  it('returns undefined when nothing matches', () => {
    expect(firstMatching([1, 2, 3], (n) => n > 10)).toBeUndefined()
  })
  it('returns the element itself (same reference), not a copy', () => {
    const target = { id: 'b' }
    const arr = [{ id: 'a' }, target, { id: 'c' }]
    expect(firstMatching(arr, (x) => x.id === 'b')).toBe(target)
  })
  it('does not mutate the input array', () => {
    const input = [1, 2, 3]
    firstMatching(input, (n) => n === 2)
    expect(input).toEqual([1, 2, 3])
  })
})

describe('required array-method technique', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)
  const requiredMethods = {
    doubled: 'map',
    evens: 'filter',
    sumOf: 'reduce',
    firstMatching: 'find',
  }

  for (const [functionName, requiredMethod] of Object.entries(requiredMethods)) {
    it(`${functionName} uses ${requiredMethod} without a hand-written loop`, () => {
      const implementation = findFunction(sourceFile, functionName)
      expect(
        directlyReturnsParameterMethod(
          implementation,
          functionName === 'firstMatching' ? 'arr' : 'nums',
          requiredMethod,
        ),
        `${functionName} must directly return the result of ${requiredMethod} on its input`,
      ).toBe(true)
      expect(
        hasLoopStatement(implementation),
        `${functionName} must not delegate to a hand-written loop`,
      ).toBe(false)
    })
  }
})
