import { describe, expect, it } from 'vitest'
import { appended, removedAt, withUpdatedField } from '../src/index.js'

describe('withUpdatedField', () => {
  it('returns a copy with the existing field updated', () => {
    expect(withUpdatedField({ a: 1, b: 2 }, 'b', 9)).toEqual({ a: 1, b: 9 })
  })
  it('adds the key when it was not present before', () => {
    expect(withUpdatedField({ a: 1 }, 'c', 3)).toEqual({ a: 1, c: 3 })
  })
  it('works for several representative inputs (not one lucky case)', () => {
    expect(withUpdatedField({ name: 'Ada', role: 'dev' }, 'role', 'lead')).toEqual({
      name: 'Ada',
      role: 'lead',
    })
    expect(withUpdatedField({ count: 0 }, 'count', 5)).toEqual({ count: 5 })
  })
  it('leaves the input object untouched — copy, do not mutate', () => {
    // The whole point: updating the copy must NOT reach back into the caller's object.
    const input = { a: 1, b: 2 }
    withUpdatedField(input, 'b', 9)
    expect(input).toEqual({ a: 1, b: 2 })
  })
  it('returns a different object reference, not the same one', () => {
    const input = { a: 1 }
    expect(withUpdatedField(input, 'a', 2)).not.toBe(input)
  })
})

describe('appended', () => {
  it('returns a new array with the item added at the end', () => {
    expect(appended([1, 2], 3)).toEqual([1, 2, 3])
  })
  it('appends onto an empty array', () => {
    expect(appended([], 'first')).toEqual(['first'])
  })
  it('works for several representative inputs', () => {
    expect(appended(['a', 'b'], 'c')).toEqual(['a', 'b', 'c'])
    expect(appended([true], false)).toEqual([true, false])
  })
  it('leaves the input array untouched — copy, do not mutate', () => {
    // A `push`-based answer would mutate this array and fail here.
    const input = [1, 2]
    appended(input, 3)
    expect(input).toEqual([1, 2])
  })
  it('returns a different array reference, not the same one', () => {
    const input = [1]
    expect(appended(input, 2)).not.toBe(input)
  })
})

describe('removedAt', () => {
  it('removes the element at the given index', () => {
    expect(removedAt(['a', 'b', 'c'], 1)).toEqual(['a', 'c'])
  })
  it('removes the first and the last element correctly', () => {
    expect(removedAt(['a', 'b', 'c'], 0)).toEqual(['b', 'c'])
    expect(removedAt(['a', 'b', 'c'], 2)).toEqual(['a', 'b'])
  })
  it('returns an unchanged fresh copy for negative and positive out-of-range indexes', () => {
    for (const index of [-1, 3, 9]) {
      const input = [1, 2, 3]
      const result = removedAt(input, index)

      expect(result).toEqual(input)
      expect(result).not.toBe(input)
      expect(input).toEqual([1, 2, 3])
    }
  })
  it('leaves the input array untouched — copy, do not mutate', () => {
    // A `splice`-based answer would mutate this array and fail here.
    const input = ['a', 'b', 'c']
    removedAt(input, 1)
    expect(input).toEqual(['a', 'b', 'c'])
  })
  it('returns a different array reference, not the same one', () => {
    const input = [1, 2, 3]
    expect(removedAt(input, 0)).not.toBe(input)
  })
})
