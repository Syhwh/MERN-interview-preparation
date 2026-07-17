import { describe, expect, it } from 'vitest'
import { sum, sumDeep, sumSafe, sumTail } from '../src/index.js'

describe('recursion-array-sum — normal cases', () => {
  it('sum adds a flat array of numbers', () => {
    expect(sum([1, 2, 3, 4])).toBe(10)
    expect(sum([10, 20, 30])).toBe(60)
  })

  it('sumTail adds a flat array of numbers', () => {
    expect(sumTail([1, 2, 3, 4])).toBe(10)
    expect(sumTail([10, 20, 30])).toBe(60)
  })

  it('sumTail accepts an explicit starting accumulator', () => {
    expect(sumTail([1, 2, 3], 100)).toBe(106)
  })

  it('sum and sumTail agree on the same input', () => {
    const arr = [5, 8, 13, 21, 34]
    expect(sum(arr)).toBe(sumTail(arr))
    expect(sum(arr)).toBe(81)
  })

  it('sumDeep adds numbers across nesting', () => {
    expect(sumDeep([1, [2, [3, 4]], 5])).toBe(15)
    expect(sumDeep([[1, 2], [3, [4, [5]]]])).toBe(15)
  })

  it('sumSafe adds a flat array of numbers', () => {
    expect(sumSafe([1, 2, 3, 4])).toBe(10)
    expect(sumSafe([10, 20, 30])).toBe(60)
  })
})

describe('recursion-array-sum — edge cases', () => {
  it('all four return 0 for an empty array', () => {
    expect(sum([])).toBe(0)
    expect(sumTail([])).toBe(0)
    expect(sumDeep([])).toBe(0)
    expect(sumSafe([])).toBe(0)
  })

  it('handle a single element', () => {
    expect(sum([7])).toBe(7)
    expect(sumTail([7])).toBe(7)
    expect(sumDeep([7])).toBe(7)
    expect(sumSafe([7])).toBe(7)
  })

  it('handle negative numbers', () => {
    expect(sum([-1, -2, -3])).toBe(-6)
    expect(sumTail([5, -8, 3])).toBe(0)
    expect(sumDeep([-1, [-2, [-3]]])).toBe(-6)
    expect(sumSafe([-10, 4, 6])).toBe(0)
  })

  it('sumDeep handles deeply nested arrays', () => {
    expect(sumDeep([1, [2, [3, [4, [5]]]]])).toBe(15)
    expect(sumDeep([[], [[]], [[[]]]])).toBe(0)
  })

  it('sumDeep skips non-number leaves', () => {
    expect(sumDeep([1, 'a', null, [2, undefined, [3]], true, { v: 9 }])).toBe(6)
  })

  it('sumDeep skips NaN', () => {
    expect(sumDeep([1, NaN, [2, NaN, [3]]])).toBe(6)
  })

  it('sumSafe does not overflow the stack on a very large array', () => {
    const big = new Array(200_000).fill(1)
    expect(sumSafe(big)).toBe(200_000)
  })

  it('sumSafe stays correct on a large array of varied values', () => {
    // 0 + 1 + 2 + ... + 99999 = 4999950000
    const big = Array.from({ length: 100_000 }, (_, i) => i)
    expect(sumSafe(big)).toBe(4_999_950_000)
  })
})
