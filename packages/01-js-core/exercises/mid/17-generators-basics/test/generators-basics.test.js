import { describe, expect, it } from 'vitest'
import { chunk, enumerate, range, zip } from '../src/index.js'

describe('generators-basics — normal cases', () => {
  it('range yields ascending values up to (not including) end', () => {
    expect([...range(0, 5)]).toEqual([0, 1, 2, 3, 4])
    expect([...range(2, 8, 2)]).toEqual([2, 4, 6])
  })

  it('range counts down with a negative step', () => {
    expect([...range(5, 0, -1)]).toEqual([5, 4, 3, 2, 1])
  })

  it('zip pairs elements positionally', () => {
    expect([...zip([1, 2, 3], ['a', 'b', 'c'])]).toEqual([
      [1, 'a'],
      [2, 'b'],
      [3, 'c'],
    ])
  })

  it('zip stops at the shortest input', () => {
    expect([...zip([1, 2, 3], ['a', 'b'])]).toEqual([
      [1, 'a'],
      [2, 'b'],
    ])
  })

  it('enumerate yields [index, value] pairs', () => {
    expect([...enumerate(['a', 'b', 'c'])]).toEqual([
      [0, 'a'],
      [1, 'b'],
      [2, 'c'],
    ])
  })

  it('enumerate honors a custom start index', () => {
    expect([...enumerate(['a', 'b'], 1)]).toEqual([
      [1, 'a'],
      [2, 'b'],
    ])
  })

  it('chunk splits into fixed-size arrays', () => {
    expect([...chunk([1, 2, 3, 4], 2)]).toEqual([
      [1, 2],
      [3, 4],
    ])
  })

  it('all helpers consume any iterable (strings, Sets)', () => {
    expect([...enumerate('ab')]).toEqual([
      [0, 'a'],
      [1, 'b'],
    ])
    expect([...zip('ab', new Set([1, 2]))]).toEqual([
      ['a', 1],
      ['b', 2],
    ])
    expect([...chunk('abc', 2)]).toEqual([['a', 'b'], ['c']])
  })
})

describe('generators-basics — edge cases', () => {
  it('handles empty iterables', () => {
    expect([...range(0, 0)]).toEqual([])
    expect([...zip([], [1, 2])]).toEqual([])
    expect([...enumerate([])]).toEqual([])
    expect([...chunk([], 2)]).toEqual([])
  })

  it('zip with no iterables yields nothing', () => {
    expect([...zip()]).toEqual([])
  })

  it("chunk's last chunk is short when length isn't a multiple of size", () => {
    expect([...chunk([1, 2, 3, 4, 5], 2)]).toEqual([[1, 2], [3, 4], [5]])
    expect([...chunk([1], 3)]).toEqual([[1]])
  })

  it('chunk rejects a non-positive or non-integer size with RangeError', () => {
    expect(() => [...chunk([1, 2], 0)]).toThrow(RangeError)
    expect(() => [...chunk([1, 2], -1)]).toThrow(RangeError)
    expect(() => [...chunk([1, 2], 1.5)]).toThrow(RangeError)
  })

  it('range rejects a zero step with RangeError', () => {
    expect(() => [...range(0, 5, 0)]).toThrow(RangeError)
  })

  it('range yields nothing when start is already past end', () => {
    expect([...range(5, 5)]).toEqual([])
    expect([...range(0, 5, -1)]).toEqual([])
  })

  it('generators are lazy — range(0, 1e9) is not materialized to take a few', () => {
    const gen = range(0, 1e9)
    expect(gen.next().value).toBe(0)
    expect(gen.next().value).toBe(1)
    expect(gen.next().value).toBe(2)
  })
})
