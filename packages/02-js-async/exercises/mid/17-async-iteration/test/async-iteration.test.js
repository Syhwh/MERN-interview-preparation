import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { asyncFrom, collect, mapAsync, range, take } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

// A probe async source: records every value at the moment it is YIELDED, so a
// test can assert how many values a combinator actually pulled. Its iterator is
// its own object with a real `return` spy for cleanup assertions.
function makeProbe(values) {
  const pulls = []
  let i = 0
  let closed = false
  const it = {
    async next() {
      if (closed || i >= values.length) return { value: undefined, done: true }
      const value = values[i++]
      pulls.push(value)
      return { value, done: false }
    },
    return: vi.fn(async () => {
      closed = true
      return { value: undefined, done: true }
    }),
    [Symbol.asyncIterator]() {
      return this
    },
  }
  return { source: it, pulls, returnSpy: it.return }
}

describe('range — correctness', () => {
  it('yields the half-open range [start, end)', () => {
    expect([...range(1, 5)]).toEqual([1, 2, 3, 4])
  })

  it('yields nothing when end <= start', () => {
    expect([...range(5, 5)]).toEqual([])
    expect([...range(5, 1)]).toEqual([])
  })

  it('supports negative and zero-crossing bounds', () => {
    expect([...range(-2, 2)]).toEqual([-2, -1, 0, 1])
  })

  it('returns a fresh, independent iterator on every call', () => {
    const a = range(0, 3)
    const b = range(0, 3)
    expect([...a]).toEqual([0, 1, 2])
    expect([...b]).toEqual([0, 1, 2]) // not exhausted by draining `a`
  })

  it('is lazy: values are produced on demand, not up front', () => {
    const g = range(0, 1000)
    expect(g.next()).toEqual({ value: 0, done: false })
    expect(g.next()).toEqual({ value: 1, done: false })
  })
})

describe('range — input validation', () => {
  it('throws TypeError when iterated with non-integer bounds', () => {
    expect(() => [...range(1.5, 3)]).toThrow(TypeError)
    expect(() => [...range(0, 'x')]).toThrow(TypeError)
    expect(() => [...range(NaN, 3)]).toThrow(TypeError)
  })
})

describe('asyncFrom — correctness', () => {
  it('yields every value in order once its delays elapse', async () => {
    const collected = collect(asyncFrom(['a', 'b', 'c'], 100))
    await vi.advanceTimersByTimeAsync(300)
    await expect(collected).resolves.toEqual(['a', 'b', 'c'])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not yield the next value until its delay has elapsed', async () => {
    const iterator = asyncFrom(['x', 'y'], 100)[Symbol.asyncIterator]()
    const first = iterator.next()
    await vi.advanceTimersByTimeAsync(99)
    // Only 99ms in: the first value's 100ms timer has not fired yet.
    expect(vi.getTimerCount()).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    await expect(first).resolves.toEqual({ value: 'x', done: false })
  })

  it('yields nothing for an empty source and schedules no leftover timers', async () => {
    const collected = collect(asyncFrom([], 100))
    await vi.advanceTimersByTimeAsync(100)
    await expect(collected).resolves.toEqual([])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('accepts any sync iterable, not just arrays (a Set)', async () => {
    const collected = collect(asyncFrom(new Set([1, 2, 3]), 10))
    await vi.advanceTimersByTimeAsync(30)
    await expect(collected).resolves.toEqual([1, 2, 3])
  })
})

describe('asyncFrom — input validation', () => {
  it('rejects when values is not a sync iterable', async () => {
    await expect(collect(asyncFrom(5, 0))).rejects.toThrow(TypeError)
  })

  it('rejects on a negative or non-integer delay', async () => {
    await expect(collect(asyncFrom([1], -1))).rejects.toThrow(TypeError)
    await expect(collect(asyncFrom([1], 1.5))).rejects.toThrow(TypeError)
  })
})

describe('collect — correctness & validation', () => {
  it('drains an async iterable into an array', async () => {
    const collected = collect(asyncFrom([10, 20], 5))
    await vi.advanceTimersByTimeAsync(10)
    await expect(collected).resolves.toEqual([10, 20])
  })

  it('resolves [] for an empty async iterable', async () => {
    const collected = collect(asyncFrom([], 5))
    await vi.advanceTimersByTimeAsync(5)
    await expect(collected).resolves.toEqual([])
  })

  it('rejects with TypeError on a non-async-iterable (a plain array is not one)', async () => {
    await expect(collect([1, 2, 3])).rejects.toThrow(TypeError)
    await expect(collect(null)).rejects.toThrow(TypeError)
    await expect(collect(42)).rejects.toThrow(TypeError)
  })
})

describe('mapAsync — correctness', () => {
  it('maps each value through fn, preserving order', async () => {
    const collected = collect(mapAsync(asyncFrom([1, 2, 3], 10), (n) => n * 10))
    await vi.advanceTimersByTimeAsync(30)
    await expect(collected).resolves.toEqual([10, 20, 30])
  })

  it('is lazy: pulling one mapped value pulls exactly one upstream value', async () => {
    const { source, pulls } = makeProbe([1, 2, 3, 4, 5])
    const mapped = mapAsync(source, (n) => n + 100)
    const iterator = mapped[Symbol.asyncIterator]()

    expect(pulls).toEqual([]) // constructing mapAsync consumed nothing
    await expect(iterator.next()).resolves.toEqual({ value: 101, done: false })
    expect(pulls).toEqual([1]) // one out => one in
    await expect(iterator.next()).resolves.toEqual({ value: 102, done: false })
    expect(pulls).toEqual([1, 2]) // still 1:1, no read-ahead
  })

  it('rejects with TypeError on a non-async-iterable source', async () => {
    const iterator = mapAsync([1, 2], (n) => n)[Symbol.asyncIterator]()
    await expect(iterator.next()).rejects.toThrow(TypeError)
  })

  it('rejects with TypeError when fn is not a function', async () => {
    const iterator = mapAsync(asyncFrom([1], 0), 'nope')[Symbol.asyncIterator]()
    await expect(iterator.next()).rejects.toThrow(TypeError)
  })
})

describe('take — correctness', () => {
  it('yields the first n values then stops', async () => {
    const collected = collect(take(asyncFrom([1, 2, 3, 4, 5], 10), 3))
    await vi.advanceTimersByTimeAsync(30)
    await expect(collected).resolves.toEqual([1, 2, 3])
    expect(vi.getTimerCount()).toBe(0)
  })

  it('is lazy: take(source, n) pulls exactly n values, no more', async () => {
    const { source, pulls } = makeProbe([1, 2, 3, 4, 5])
    await expect(collect(take(source, 2))).resolves.toEqual([1, 2])
    expect(pulls).toEqual([1, 2]) // values 3,4,5 were never pulled
  })

  it('CLOSES the source: it calls the source iterator return() when it stops', async () => {
    const { source, returnSpy } = makeProbe([1, 2, 3, 4])
    await collect(take(source, 2))
    expect(returnSpy).toHaveBeenCalledTimes(1)
  })

  it('yields all values without error when n exceeds the source length', async () => {
    const { source, pulls } = makeProbe([1, 2])
    await expect(collect(take(source, 10))).resolves.toEqual([1, 2])
    expect(pulls).toEqual([1, 2])
  })

  it('yields nothing for n === 0 and leaves the source untouched', async () => {
    const { source, pulls, returnSpy } = makeProbe([1, 2, 3])
    await expect(collect(take(source, 0))).resolves.toEqual([])
    expect(pulls).toEqual([]) // never opened the source
    expect(returnSpy).not.toHaveBeenCalled()
  })
})

describe('take — input validation', () => {
  it('rejects with TypeError on a non-async-iterable source', async () => {
    const iterator = take([1, 2], 1)[Symbol.asyncIterator]()
    await expect(iterator.next()).rejects.toThrow(TypeError)
  })

  it('rejects with TypeError on a negative or non-integer n', async () => {
    const neg = take(asyncFrom([1, 2], 0), -1)[Symbol.asyncIterator]()
    await expect(neg.next()).rejects.toThrow(TypeError)
    const frac = take(asyncFrom([1, 2], 0), 1.5)[Symbol.asyncIterator]()
    await expect(frac.next()).rejects.toThrow(TypeError)
  })
})
