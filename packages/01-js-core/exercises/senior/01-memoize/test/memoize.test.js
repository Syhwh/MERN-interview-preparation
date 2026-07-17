import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { memoize } from '../src/index.js'

describe('memoize — normal cases', () => {
  it('returns the same result as the original function', () => {
    const memoized = memoize((a, b) => a + b)
    expect(memoized(2, 3)).toBe(5)
    expect(memoized(10, -4)).toBe(6)
  })

  it('invokes the function only once per distinct argument list', () => {
    const fn = vi.fn((n) => n * n)
    const memoized = memoize(fn)
    memoized(4)
    memoized(4)
    memoized(4)
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(5)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('supports multi-argument functions', () => {
    const fn = vi.fn((a, b, c) => `${a}|${b}|${c}`)
    const memoized = memoize(fn)
    expect(memoized(1, 2, 3)).toBe('1|2|3')
    expect(memoized(1, 2, 3)).toBe('1|2|3')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(memoized(3, 2, 1)).toBe('3|2|1')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('uses a custom resolver when provided', () => {
    const fn = vi.fn((user) => user.name.toUpperCase())
    const memoized = memoize(fn, { resolver: (user) => user.id })
    expect(memoized({ id: 1, name: 'ada' })).toBe('ADA')
    // Different object, same resolver key → cache hit.
    expect(memoized({ id: 1, name: 'grace' })).toBe('ADA')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('forwards `this` to the wrapped function', () => {
    const obj = {
      factor: 10,
      scale: memoize(function (n) {
        return n * this.factor
      }),
    }
    expect(obj.scale(3)).toBe(30)
  })

  it('exposes clear(), delete(...args) and size', () => {
    const fn = vi.fn((n) => n + 1)
    const memoized = memoize(fn)
    memoized(1)
    memoized(2)
    expect(memoized.size).toBe(2)

    expect(memoized.delete(1)).toBe(true)
    expect(memoized.delete(99)).toBe(false)
    expect(memoized.size).toBe(1)
    memoized(1)
    expect(fn).toHaveBeenCalledTimes(3)

    memoized.clear()
    expect(memoized.size).toBe(0)
    memoized(2)
    expect(fn).toHaveBeenCalledTimes(4)
  })
})

describe('memoize — edge cases', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('handles zero-argument functions', () => {
    const fn = vi.fn(() => 42)
    const memoized = memoize(fn)
    expect(memoized()).toBe(42)
    expect(memoized()).toBe(42)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('distinguishes types: 1 vs "1", null vs undefined', () => {
    const fn = vi.fn((x) => typeof x)
    const memoized = memoize(fn)
    expect(memoized(1)).toBe('number')
    expect(memoized('1')).toBe('string')
    expect(memoized(null)).toBe('object')
    expect(memoized(undefined)).toBe('undefined')
    expect(fn).toHaveBeenCalledTimes(4)
  })

  it('distinguishes f() from f(undefined)', () => {
    const fn = vi.fn((...args) => args.length)
    const memoized = memoize(fn)
    expect(memoized()).toBe(0)
    expect(memoized(undefined)).toBe(1)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('treats NaN as equal to NaN, and +0 as equal to -0 (SameValueZero)', () => {
    const fn = vi.fn((x) => x)
    const memoized = memoize(fn)
    memoized(NaN)
    memoized(NaN)
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(+0)
    memoized(-0)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('keys objects by reference identity, not structure', () => {
    const fn = vi.fn((o) => o.v)
    const memoized = memoize(fn)
    const a = { v: 1 }
    const b = { v: 1 }
    memoized(a)
    memoized(a)
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(b)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('recomputes after ttlMs has elapsed (lazy expiry)', () => {
    const fn = vi.fn((n) => n * 2)
    const memoized = memoize(fn, { ttlMs: 1000 })
    memoized(5)
    vi.advanceTimersByTime(999)
    memoized(5)
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1) // age is now exactly ttlMs → stale
    memoized(5)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('evicts the least-recently-used entry beyond maxSize', () => {
    const fn = vi.fn((n) => n)
    const memoized = memoize(fn, { maxSize: 2 })
    memoized(1) // cache: [1]
    memoized(2) // cache: [1, 2]
    memoized(3) // evicts 1 → cache: [2, 3]
    expect(fn).toHaveBeenCalledTimes(3)
    memoized(2)
    memoized(3)
    expect(fn).toHaveBeenCalledTimes(3) // both still cached
    memoized(1) // recompute
    expect(fn).toHaveBeenCalledTimes(4)
  })

  it('a cache hit refreshes recency', () => {
    const fn = vi.fn((n) => n)
    const memoized = memoize(fn, { maxSize: 2 })
    memoized(1) // cache: [1]
    memoized(2) // cache: [1, 2]
    memoized(1) // hit → recency: [2, 1]
    memoized(3) // evicts 2 → cache: [1, 3]
    expect(fn).toHaveBeenCalledTimes(3)
    memoized(1)
    expect(fn).toHaveBeenCalledTimes(3) // 1 survived
    memoized(2)
    expect(fn).toHaveBeenCalledTimes(4) // 2 was evicted
  })

  it('works with maxSize: 1', () => {
    const fn = vi.fn((n) => n)
    const memoized = memoize(fn, { maxSize: 1 })
    memoized(1)
    memoized(1)
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(2)
    memoized(1)
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('does not cache synchronous throws', () => {
    let shouldThrow = true
    const fn = vi.fn((n) => {
      if (shouldThrow) throw new Error('boom')
      return n
    })
    const memoized = memoize(fn)
    expect(() => memoized(1)).toThrow('boom')
    shouldThrow = false
    expect(memoized(1)).toBe(1)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('shares a pending promise between concurrent callers (no dogpile)', async () => {
    let resolveIt
    const fn = vi.fn(() => new Promise((resolve) => (resolveIt = resolve)))
    const memoized = memoize(fn)
    const p1 = memoized('key')
    const p2 = memoized('key')
    expect(p1).toBe(p2)
    expect(fn).toHaveBeenCalledTimes(1)
    resolveIt('done')
    await expect(p1).resolves.toBe('done')
  })

  it('evicts rejected promises so the next call retries', async () => {
    let fail = true
    const fn = vi.fn(async (n) => {
      if (fail) throw new Error('transient')
      return n * 10
    })
    const memoized = memoize(fn)
    await expect(memoized(3)).rejects.toThrow('transient')
    fail = false
    await expect(memoized(3)).resolves.toBe(30)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('a rejected-promise eviction does not clobber a newer entry for the same key', async () => {
    let behavior = 'reject'
    const fn = vi.fn(async () => {
      if (behavior === 'reject') return Promise.reject(new Error('old'))
      return 'fresh'
    })
    const memoized = memoize(fn)
    const oldPromise = memoized('k')
    memoized.delete('k')
    behavior = 'resolve'
    const freshPromise = memoized('k')
    await expect(oldPromise).rejects.toThrow('old')
    // The old rejection settling must not evict the fresh entry.
    await expect(memoized('k')).resolves.toBe('fresh')
    expect(freshPromise).toBe(memoized('k'))
    expect(fn).toHaveBeenCalledTimes(2)
  })
})
