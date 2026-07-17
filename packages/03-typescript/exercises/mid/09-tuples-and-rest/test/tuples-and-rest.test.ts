import { describe, expect, it } from 'vitest'
import { head, sum, tail, zip } from '#ex/mid/09-tuples-and-rest'

describe('tuples and rest — normal cases', () => {
  it('zip pairs equal-length arrays', () => {
    expect(zip([1, 2, 3], ['a', 'b', 'c'])).toEqual([
      [1, 'a'],
      [2, 'b'],
      [3, 'c'],
    ])
  })

  it('sum adds all rest arguments', () => {
    expect(sum(1, 2, 3, 4)).toBe(10)
  })

  it('head returns the first element and tail returns the rest', () => {
    expect(head([10, 20, 30])).toBe(10)
    expect(tail([10, 20, 30])).toEqual([20, 30])
  })
})

describe('tuples and rest — edge cases', () => {
  it('zip stops at the shorter length', () => {
    expect(zip([1, 2, 3], ['a', 'b'])).toEqual([
      [1, 'a'],
      [2, 'b'],
    ])
    expect(zip([1], ['a', 'b', 'c'])).toEqual([[1, 'a']])
  })

  it('zip of any empty array is empty', () => {
    expect(zip([], ['a'])).toEqual([])
    expect(zip([1], [])).toEqual([])
  })

  it('sum with no arguments is 0', () => {
    expect(sum()).toBe(0)
  })

  it('head is undefined and tail is [] for an empty array', () => {
    expect(head([])).toBeUndefined()
    expect(tail([])).toEqual([])
  })

  it('tail does not mutate its input', () => {
    const input = [1, 2, 3]
    tail(input)
    expect(input).toEqual([1, 2, 3])
  })
})
