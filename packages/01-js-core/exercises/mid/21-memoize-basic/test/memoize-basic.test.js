import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { memoize } from '../src/index.js'

describe('memoize — correctness', () => {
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

  it('returns the identical cached reference on a hit (proves it caches, not recomputes)', () => {
    const fn = vi.fn(() => ({ fresh: true }))
    const memoized = memoize(fn)
    const first = memoized('k')
    const second = memoized('k')
    expect(second).toBe(first) // same object reference
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('caches falsy and undefined results by membership, not truthiness', () => {
    const fn = vi.fn((value) => value)
    const memoized = memoize(fn)
    for (const value of [undefined, false, 0, '']) {
      expect(memoized(value)).toBe(value)
      expect(memoized(value)).toBe(value)
    }
    expect(fn).toHaveBeenCalledTimes(4)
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

  it('exposes size as readonly', () => {
    const memoized = memoize((n) => n)
    memoized(1)
    expect(Reflect.set(memoized, 'size', 999)).toBe(false)
    expect(memoized.size).toBe(1)
  })
})

describe('memoize — key derivation (SameValueZero, per-argument)', () => {
  it('handles zero-argument functions', () => {
    const fn = vi.fn(() => 42)
    const memoized = memoize(fn)
    expect(memoized()).toBe(42)
    expect(memoized()).toBe(42)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('distinguishes primitive types: number vs string vs bigint vs boolean', () => {
    const fn = vi.fn((x) => typeof x)
    const memoized = memoize(fn)
    memoized(1)
    memoized('1')
    memoized(1n)
    memoized(true)
    memoized('true')
    expect(fn).toHaveBeenCalledTimes(5)
  })

  it('distinguishes null vs undefined vs f() vs f(undefined)', () => {
    const fn = vi.fn((...args) => `${args.length}:${String(args[0])}`)
    const memoized = memoize(fn)
    memoized(null)
    memoized(undefined)
    memoized() // zero args
    expect(fn).toHaveBeenCalledTimes(3)
    memoized() // f() again → cached
    memoized(undefined) // f(undefined) again → cached
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('treats NaN as equal to NaN, and +0 as equal to -0 (SameValueZero)', () => {
    const fn = vi.fn((x) => x)
    const memoized = memoize(fn)
    memoized(Number.NaN)
    memoized(Number.NaN)
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(+0)
    memoized(-0)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does not collide across argument boundaries (key is not a naive join)', () => {
    // memoized('a b') (one arg) must differ from memoized('a', 'b') (two args);
    // a `.join(' ')` key without escaping would conflate them.
    const fn = vi.fn((...args) => args.join('|'))
    const memoized = memoize(fn)
    expect(memoized('a b')).toBe('a b')
    expect(memoized('a', 'b')).toBe('a|b')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('collapses distinct objects under the default key (the documented resolver limitation)', () => {
    const fn = vi.fn((obj) => Object.keys(obj))
    const memoized = memoize(fn)
    expect(memoized({ a: 1 })).toEqual(['a'])
    // A different object → same default tag → cache hit returns the FIRST result.
    expect(memoized({ b: 2 })).toEqual(['a'])
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('keys symbols by identity rather than their description', () => {
    const fn = vi.fn((value) => value)
    const memoized = memoize(fn)
    const first = Symbol('same-description')
    const second = Symbol('same-description')
    expect(memoized(first)).toBe(first)
    expect(memoized(first)).toBe(first)
    expect(memoized(second)).toBe(second)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('collapses object and function arguments to the same default reference tag', () => {
    const fn = vi.fn((value) => typeof value)
    const memoized = memoize(fn)
    expect(memoized({ id: 1 })).toBe('object')
    expect(memoized(() => {})).toBe('object')
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('memoize — custom resolver', () => {
  it('uses a custom resolver to key object arguments meaningfully', () => {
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

  it('delete(...args) targets the resolver-derived key', () => {
    const fn = vi.fn((user) => user.name)
    const memoized = memoize(fn, { resolver: (user) => user.id })
    memoized({ id: 7, name: 'x' })
    expect(memoized.size).toBe(1)
    expect(memoized.delete({ id: 7, name: 'whatever' })).toBe(true)
    expect(memoized.size).toBe(0)
  })
})

describe('memoize — this binding', () => {
  it('forwards `this` to the wrapped function', () => {
    const obj = {
      factor: 10,
      scale: memoize(function (n) {
        return n * this.factor
      }),
    }
    expect(obj.scale(3)).toBe(30)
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

describe('memoize — TTL (lazy expiry)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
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

  it('a stale-but-untouched entry still counts in size until read or deleted', () => {
    const fn = vi.fn((n) => n)
    const memoized = memoize(fn, { ttlMs: 1000 })
    memoized(1)
    expect(memoized.size).toBe(1)
    vi.advanceTimersByTime(5000) // entry is now stale but never touched
    expect(memoized.size).toBe(1) // still counted — expiry is lazy
    memoized(1) // read recomputes and refreshes the same key
    expect(fn).toHaveBeenCalledTimes(2)
    expect(memoized.size).toBe(1)
  })

  it('delete removes a stale-but-unread entry', () => {
    const memoized = memoize((n) => n, { ttlMs: 1000 })
    memoized(1)
    vi.advanceTimersByTime(5000)
    expect(memoized.size).toBe(1)
    expect(memoized.delete(1)).toBe(true)
    expect(memoized.size).toBe(0)
  })
})

describe('memoize — failure & purity', () => {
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

  it('does not mutate frozen arguments', () => {
    const fn = vi.fn((cfg) => cfg.a + cfg.b)
    const memoized = memoize(fn, { resolver: (cfg) => `${cfg.a},${cfg.b}` })
    const cfg = deepFreeze({ a: 1, b: 2 })
    expect(memoized(cfg)).toBe(3)
    expect(memoized(cfg)).toBe(3)
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('memoize — O(1) lookup at scale (performance)', () => {
  // A Map-backed cache keeps every hit an O(1) get. A per-call scan of all entries
  // would be O(n) per call → O(n^2) over the run and would time out here.
  it('caches many distinct keys and answers repeats without rescanning', () => {
    const fn = vi.fn((n) => n * n)
    const memoized = memoize(fn)
    const N = 50_000
    for (let i = 0; i < N; i++) expect(memoized(i)).toBe(i * i)
    expect(memoized.size).toBe(N)
    expect(fn).toHaveBeenCalledTimes(N)
    // A second full pass is all cache hits — fn is not called again.
    for (let i = 0; i < N; i++) expect(memoized(i)).toBe(i * i)
    expect(fn).toHaveBeenCalledTimes(N)
  })
})
