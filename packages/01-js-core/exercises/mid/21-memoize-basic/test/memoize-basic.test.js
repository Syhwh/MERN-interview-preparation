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

  it('supports multi-argument functions and is order-sensitive', () => {
    const fn = vi.fn((a, b, c) => `${a}|${b}|${c}`)
    const memoized = memoize(fn)
    expect(memoized(1, 2, 3)).toBe('1|2|3')
    expect(memoized(1, 2, 3)).toBe('1|2|3')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(memoized(3, 2, 1)).toBe('3|2|1')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('uses a custom resolver to key object arguments', () => {
    const fn = vi.fn((user) => user.name.toUpperCase())
    const memoized = memoize(fn, { resolver: (user) => user.id })
    expect(memoized({ id: 1, name: 'ada' })).toBe('ADA')
    // Different object, same resolver key → cache hit (first value returned).
    expect(memoized({ id: 1, name: 'grace' })).toBe('ADA')
    expect(fn).toHaveBeenCalledTimes(1)
    // Different id → miss.
    expect(memoized({ id: 2, name: 'grace' })).toBe('GRACE')
    expect(fn).toHaveBeenCalledTimes(2)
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

  it('distinguishes primitive types: 1 vs "1", null vs undefined', () => {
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

  it('recomputes once age reaches ttlMs, treating the exact boundary as stale', () => {
    const fn = vi.fn((n) => n * 2)
    const memoized = memoize(fn, { ttlMs: 1000 })
    memoized(5)
    vi.advanceTimersByTime(999)
    memoized(5) // age 999 < 1000 → cached
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1) // age is now exactly ttlMs → stale
    memoized(5)
    expect(fn).toHaveBeenCalledTimes(2)
    // Fresh entry is cached again from the recompute.
    memoized(5)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does not cache a synchronous throw', () => {
    let shouldThrow = true
    const fn = vi.fn((n) => {
      if (shouldThrow) throw new Error('boom')
      return n
    })
    const memoized = memoize(fn)
    expect(() => memoized(1)).toThrow('boom')
    expect(memoized.size).toBe(0)
    shouldThrow = false
    expect(memoized(1)).toBe(1)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('forwards `this` to the resolver too', () => {
    const seen = []
    const fn = vi.fn((n) => n)
    const obj = {
      salt: 'S',
      run: memoize(fn, {
        resolver(n) {
          seen.push(this.salt)
          return `${this.salt}:${n}`
        },
      }),
    }
    obj.run(1)
    obj.run(1)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(seen).toEqual(['S', 'S'])
  })
})
