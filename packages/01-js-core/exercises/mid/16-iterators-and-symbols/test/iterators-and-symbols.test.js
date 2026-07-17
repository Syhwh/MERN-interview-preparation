import { describe, expect, it } from 'vitest'
import { NumberRange, take, toArray } from '../src/index.js'

describe('iterators-and-symbols — normal cases', () => {
  it('NumberRange works with spread', () => {
    expect([...new NumberRange(0, 5)]).toEqual([0, 1, 2, 3, 4])
  })

  it('NumberRange works with for...of', () => {
    const seen = []
    for (const n of new NumberRange(1, 4)) seen.push(n)
    expect(seen).toEqual([1, 2, 3])
  })

  it('NumberRange respects a step greater than 1', () => {
    expect([...new NumberRange(0, 10, 3)]).toEqual([0, 3, 6, 9])
  })

  it('NumberRange works with Array.from and destructuring', () => {
    expect(Array.from(new NumberRange(0, 3))).toEqual([0, 1, 2])
    const [first, second] = new NumberRange(10, 20, 5)
    expect(first).toBe(10)
    expect(second).toBe(15)
  })

  it('take returns the first n values of an iterable', () => {
    expect(take([10, 20, 30, 40], 2)).toEqual([10, 20])
    expect(take('hello', 3)).toEqual(['h', 'e', 'l'])
  })

  it('toArray collects any iterable', () => {
    expect(toArray(new NumberRange(1, 4))).toEqual([1, 2, 3])
    expect(toArray(new Set([1, 2, 2, 3]))).toEqual([1, 2, 3])
    expect(toArray('abc')).toEqual(['a', 'b', 'c'])
  })
})

describe('iterators-and-symbols — edge cases', () => {
  it('an empty range yields nothing', () => {
    expect([...new NumberRange(5, 5)]).toEqual([])
    expect([...new NumberRange(10, 0)]).toEqual([])
  })

  it('NumberRange is re-iterable (fresh iterator each time)', () => {
    const r = new NumberRange(0, 3)
    expect([...r]).toEqual([0, 1, 2])
    expect([...r]).toEqual([0, 1, 2])
  })

  it('take stops early on an effectively-infinite range', () => {
    expect(take(new NumberRange(0, 1e9), 5)).toEqual([0, 1, 2, 3, 4])
  })

  it('take(iterable, 0) returns an empty array', () => {
    expect(take(new NumberRange(0, 100), 0)).toEqual([])
  })

  it('take with n larger than the sequence returns the whole sequence', () => {
    expect(take(new NumberRange(0, 3), 10)).toEqual([0, 1, 2])
  })

  it('toArray of an empty range is empty', () => {
    expect(toArray(new NumberRange(0, 0))).toEqual([])
  })
})
