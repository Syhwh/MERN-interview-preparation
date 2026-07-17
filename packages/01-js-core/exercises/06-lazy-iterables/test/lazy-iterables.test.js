import { describe, expect, it, vi } from 'vitest'
import { range, seq } from '../src/index.js'

describe('lazy iterables — normal cases', () => {
  it('range produces [start, end) with the default step', () => {
    expect([...range(0, 5)]).toEqual([0, 1, 2, 3, 4])
    expect([...range(2, 3)]).toEqual([2])
    expect([...range(3, 3)]).toEqual([])
  })

  it('range supports custom and negative steps', () => {
    expect([...range(0, 10, 3)]).toEqual([0, 3, 6, 9])
    expect([...range(5, 0, -1)]).toEqual([5, 4, 3, 2, 1])
  })

  it('range rejects a zero or non-finite step eagerly', () => {
    expect(() => range(0, 5, 0)).toThrow(RangeError)
    expect(() => range(0, 5, Infinity)).toThrow(RangeError)
  })

  it('seq wraps any iterable and is itself iterable (for...of and spread)', () => {
    expect([...seq(new Set(['a', 'b']))]).toEqual(['a', 'b'])
    const collected = []
    for (const value of seq([1, 2, 3])) collected.push(value)
    expect(collected).toEqual([1, 2, 3])
  })

  it('map transforms each element', () => {
    expect(seq([1, 2, 3]).map((x) => x * 2).toArray()).toEqual([2, 4, 6])
  })

  it('filter keeps matching elements', () => {
    expect(seq([1, 2, 3, 4]).filter((x) => x % 2 === 0).toArray()).toEqual([2, 4])
  })

  it('take and drop slice the sequence', () => {
    expect(seq(range(0, 10)).drop(3).take(4).toArray()).toEqual([3, 4, 5, 6])
    expect(seq([1, 2]).take(5).toArray()).toEqual([1, 2])
    expect(seq([1, 2]).drop(5).toArray()).toEqual([])
  })

  it('flatMap maps and flattens one level', () => {
    expect(seq([1, 2, 3]).flatMap((x) => [x, x * 10]).toArray()).toEqual([1, 10, 2, 20, 3, 30])
  })

  it('reduce folds the sequence, seeding from the first element when init is omitted', () => {
    expect(seq([1, 2, 3, 4]).reduce((acc, x) => acc + x, 100)).toBe(110)
    expect(seq([1, 2, 3]).reduce((acc, x) => acc + x)).toBe(6)
  })

  it('first returns the first element, or undefined when empty', () => {
    expect(seq([7, 8]).first()).toBe(7)
    expect(seq([]).first()).toBeUndefined()
  })

  it('stages compose over an infinite range', () => {
    const result = seq(range(1)) // 1, 2, 3, ... (infinite)
      .map((n) => n * n) // 1, 4, 9, 16, 25, ...
      .filter((n) => n % 2 === 1) // 1, 9, 25, ...
      .take(3)
      .toArray()
    expect(result).toEqual([1, 9, 25])
  })
})

describe('lazy iterables — edge cases', () => {
  it('building a chain executes nothing until consumption', () => {
    const mapper = vi.fn((x) => x)
    const predicate = vi.fn(() => true)
    seq([1, 2, 3]).map(mapper).filter(predicate).take(2)
    expect(mapper).not.toHaveBeenCalled()
    expect(predicate).not.toHaveBeenCalled()
  })

  it('take(3) on an infinite chain calls the mapper exactly 3 times and terminates', () => {
    const mapper = vi.fn((x) => x * 2)
    const result = seq(range(0)).map(mapper).take(3).toArray()
    expect(result).toEqual([0, 2, 4])
    expect(mapper).toHaveBeenCalledTimes(3)
  })

  it('take(0) on an infinite source never pulls a single element', () => {
    let pulls = 0
    function* infinite() {
      while (true) {
        pulls++
        yield pulls
      }
    }
    expect(seq(infinite()).take(0).toArray()).toEqual([])
    expect(pulls).toBe(0)
  })

  it('a filter matching nothing on a finite source yields an empty array', () => {
    expect(seq([1, 3, 5]).filter((x) => x % 2 === 0).toArray()).toEqual([])
  })

  it('flatMap flattens one level of any iterable except strings', () => {
    const result = seq([1, [2, [3]], 'ab', new Set([4, 5]), null])
      .flatMap((x) => x)
      .toArray()
    expect(result).toEqual([1, 2, [3], 'ab', 4, 5, null])
  })

  it('take and drop reject negative, NaN, and non-integer counts with RangeError', () => {
    const s = seq([1, 2, 3])
    expect(() => s.take(-1)).toThrow(RangeError)
    expect(() => s.take(NaN)).toThrow(RangeError)
    expect(() => s.take(1.5)).toThrow(RangeError)
    expect(() => s.drop(-1)).toThrow(RangeError)
    expect(() => s.drop(NaN)).toThrow(RangeError)
  })

  it('is re-iterable when the source is re-iterable (array)', () => {
    const s = seq([1, 2, 3]).map((x) => x + 1)
    expect(s.toArray()).toEqual([2, 3, 4])
    expect(s.toArray()).toEqual([2, 3, 4])
  })

  it('a generator source is single-pass: the second consumption is empty', () => {
    function* gen() {
      yield 1
      yield 2
    }
    const s = seq(gen()).map((x) => x * 10)
    expect(s.toArray()).toEqual([10, 20])
    expect(s.toArray()).toEqual([])
  })

  it('truncation by take propagates return(): the source generator finally runs', () => {
    const cleanup = vi.fn()
    function* source() {
      try {
        yield 1
        yield 2
        yield 3
      } finally {
        cleanup()
      }
    }
    expect(seq(source()).map((x) => x * 2).take(2).toArray()).toEqual([2, 4])
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('first closes the chain: the source generator finally runs', () => {
    const cleanup = vi.fn()
    function* source() {
      try {
        yield 'a'
        yield 'b'
      } finally {
        cleanup()
      }
    }
    expect(seq(source()).first()).toBe('a')
    expect(cleanup).toHaveBeenCalledTimes(1)
  })

  it('first terminates on an infinite chain', () => {
    expect(seq(range(0)).map((x) => x + 100).first()).toBe(100)
  })

  it('reduce over an empty sequence with no initial value throws TypeError', () => {
    expect(() => seq([]).reduce((a, b) => a + b)).toThrow(TypeError)
  })
})
