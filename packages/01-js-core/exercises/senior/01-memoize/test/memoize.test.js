import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { memoize } from '../src/index.js'

// ---------------------------------------------------------------------------
// Layer 1 — Correctness
// ---------------------------------------------------------------------------
describe('memoize — correctness', () => {
  it('returns the same result as the original function', () => {
    const memoized = memoize((a, b) => a + b)
    expect(memoized(2, 3)).toBe(5)
    expect(memoized(10, -4)).toBe(6)
    expect(memoized(0, 0)).toBe(0)
  })

  it('invokes the function at most once per distinct argument list', () => {
    const fn = vi.fn((n) => n * n)
    const memoized = memoize(fn)
    // Several consecutive values, each cached after the first computation.
    for (const n of [4, 4, 4, 5, 5, 6]) memoized(n)
    expect(fn).toHaveBeenCalledTimes(3) // 4, 5, 6 — one each
    // Re-hitting all three adds no calls.
    expect([memoized(4), memoized(5), memoized(6)]).toEqual([16, 25, 36])
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('supports multi-argument functions and distinguishes argument order', () => {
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
    // Different object, same resolver key → cache hit (stale value by design).
    expect(memoized({ id: 1, name: 'grace' })).toBe('ADA')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(memoized({ id: 2, name: 'lin' })).toBe('LIN')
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

  it('forwards `this` to the resolver too', () => {
    const fn = vi.fn((n) => n)
    const obj = {
      salt: 'x',
      run: memoize(fn, {
        resolver(n) {
          return `${this.salt}:${n}`
        },
      }),
    }
    obj.run(1)
    obj.run(1)
    expect(fn).toHaveBeenCalledTimes(1)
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

// ---------------------------------------------------------------------------
// Layer 2 — Defined behavior for tricky argument identities (SameValueZero)
// ---------------------------------------------------------------------------
describe('memoize — argument identity (SameValueZero, per argument)', () => {
  it('handles zero-argument functions', () => {
    const fn = vi.fn(() => 42)
    const memoized = memoize(fn)
    expect(memoized()).toBe(42)
    expect(memoized()).toBe(42)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('distinguishes types: 1 vs "1", null vs undefined, true vs 1', () => {
    const fn = vi.fn((x) => typeof x)
    const memoized = memoize(fn)
    memoized(1)
    memoized('1')
    memoized(true)
    memoized(null)
    memoized(undefined)
    expect(fn).toHaveBeenCalledTimes(5)
  })

  it('distinguishes f() from f(undefined) — missing arg vs explicit undefined', () => {
    const fn = vi.fn((...args) => args.length)
    const memoized = memoize(fn)
    expect(memoized()).toBe(0)
    expect(memoized(undefined)).toBe(1)
    expect(memoized(undefined, undefined)).toBe(2)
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

  it('keys objects, arrays and functions by reference identity, not structure', () => {
    const fn = vi.fn((o) => o)
    const memoized = memoize(fn)
    const a = { v: 1 }
    const b = { v: 1 } // structurally identical, different reference
    memoized(a)
    memoized(a)
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(b)
    expect(fn).toHaveBeenCalledTimes(2)

    const arr = [1, 2]
    memoized(arr)
    memoized(arr)
    memoized([1, 2])
    expect(fn).toHaveBeenCalledTimes(4)
  })

  it('keys bigints separately from equal-valued numbers', () => {
    const fn = vi.fn((x) => typeof x)
    const memoized = memoize(fn)
    memoized(1n)
    memoized(1)
    expect(fn).toHaveBeenCalledTimes(2)
    memoized(1n)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('keys registered symbols by registration, unregistered symbols by identity', () => {
    const fn = vi.fn((s) => s)
    const memoized = memoize(fn)
    memoized(Symbol.for('shared'))
    memoized(Symbol.for('shared')) // same registered symbol → hit
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(Symbol('x'))
    memoized(Symbol('x')) // distinct unregistered symbols → two calls
    expect(fn).toHaveBeenCalledTimes(3)
  })
})

// ---------------------------------------------------------------------------
// Layer 3 — Anti-pattern traps: key collisions that JSON/join keyers get wrong
// ---------------------------------------------------------------------------
describe('memoize — key-collision traps (rejects lossy serialization)', () => {
  it('does not collide multi-arg with the joined single string', () => {
    // A naive `args.join(',')` keyer maps ('a','b') and ('a,b') to the same key.
    const fn = vi.fn((...args) => args.length)
    const memoized = memoize(fn)
    memoized('a', 'b')
    memoized('a,b')
    memoized('a', 'b', 'c')
    memoized('a,b,c')
    expect(fn).toHaveBeenCalledTimes(4)
  })

  it('does not collide NaN with null (JSON.stringify(NaN) === "null")', () => {
    const fn = vi.fn((x) => x)
    const memoized = memoize(fn)
    memoized(Number.NaN)
    memoized(null)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does not collide a number with its string form', () => {
    const fn = vi.fn((x) => typeof x)
    const memoized = memoize(fn)
    memoized(42)
    memoized('42')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('does not collide two distinct objects with equal shape (no deep serialization)', () => {
    const fn = vi.fn((o) => o.id)
    const memoized = memoize(fn)
    memoized({ id: 1, nested: { deep: true } })
    memoized({ id: 1, nested: { deep: true } })
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

// ---------------------------------------------------------------------------
// Layer 4 — Purity: object arguments are never mutated
// ---------------------------------------------------------------------------
describe('memoize — purity', () => {
  it('never mutates object arguments (frozen args still key and hit)', () => {
    const fn = vi.fn((o) => o.v * 2)
    const memoized = memoize(fn)
    const arg = deepFreeze({ v: 21 })
    expect(memoized(arg)).toBe(42)
    expect(memoized(arg)).toBe(42) // identity hit on a frozen object
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('does not serialize object arguments (frozen nested arg does not throw)', () => {
    const memoized = memoize((o) => o.a.b)
    const arg = deepFreeze({ a: { b: 7 }, cyclicSafe: true })
    expect(() => memoized(arg)).not.toThrow()
    expect(memoized(arg)).toBe(7)
  })
})

// ---------------------------------------------------------------------------
// Layer 5 — Determinism: no leaked/corrupt cache state across calls
// ---------------------------------------------------------------------------
describe('memoize — determinism', () => {
  it('repeated identical calls are deterministic', () => {
    const memoized = memoize((a, b) => a * b + 1)
    expectDeterministic(memoized, 6, 7)
  })

  it('a smaller call after a larger one is unaffected by the cache', () => {
    const fn = vi.fn((n) => n)
    const memoized = memoize(fn, { maxSize: 3 })
    for (const n of [1, 2, 3, 4, 5]) memoized(n)
    // 1 and 2 were evicted; 3,4,5 remain. Re-reading is stable and correct.
    expect(memoized(5)).toBe(5)
    expect(memoized(4)).toBe(4)
    expect(memoized(3)).toBe(3)
  })
})

// ---------------------------------------------------------------------------
// Layer 6 — TTL and LRU policy
// ---------------------------------------------------------------------------
describe('memoize — TTL expiry (lazy, no timers)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('recomputes once age reaches ttlMs exactly (>= boundary is stale)', () => {
    const fn = vi.fn((n) => n * 2)
    const memoized = memoize(fn, { ttlMs: 1000 })
    memoized(5)
    vi.advanceTimersByTime(999)
    memoized(5)
    expect(fn).toHaveBeenCalledTimes(1) // still fresh at 999ms
    vi.advanceTimersByTime(1) // age is now exactly ttlMs → stale
    memoized(5)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('a refreshed (recomputed) entry restarts its own TTL clock', () => {
    const fn = vi.fn((n) => n)
    const memoized = memoize(fn, { ttlMs: 100 })
    memoized(1) // t=0
    vi.advanceTimersByTime(100)
    memoized(1) // stale → recompute at t=100
    expect(fn).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(99)
    memoized(1) // t=199, only 99ms since recompute → still fresh
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

describe('memoize — LRU eviction', () => {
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
    memoized(1) // recompute — 1 was evicted
    expect(fn).toHaveBeenCalledTimes(4)
  })

  it('a cache hit refreshes recency (hit on A, insert past cap, evicts B not A)', () => {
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

  it('works with maxSize: 1 (every distinct call evicts the previous)', () => {
    const fn = vi.fn((n) => n)
    const memoized = memoize(fn, { maxSize: 1 })
    memoized(1)
    memoized(1)
    expect(fn).toHaveBeenCalledTimes(1)
    memoized(2)
    memoized(1)
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('stays bounded and correct under many distinct keys (large-input LRU)', () => {
    const fn = vi.fn((n) => n * n)
    const maxSize = 50
    const memoized = memoize(fn, { maxSize })
    // Sequentially fill far past capacity: size must never exceed maxSize.
    for (let n = 0; n < 5000; n += 1) {
      expect(memoized(n)).toBe(n * n)
      expect(memoized.size).toBeLessThanOrEqual(maxSize)
    }
    expect(fn).toHaveBeenCalledTimes(5000) // each distinct key computed once
    // The most-recent `maxSize` keys are still hot — no recompute.
    const callsBefore = fn.mock.calls.length
    for (let n = 5000 - maxSize; n < 5000; n += 1) memoized(n)
    expect(fn.mock.calls.length).toBe(callsBefore)
  })
})

// ---------------------------------------------------------------------------
// Layer 7 — Failure & async policy (failures are never cached; no dogpile)
// ---------------------------------------------------------------------------
describe('memoize — failures and async', () => {
  it('does not cache synchronous throws — the next call re-invokes fn', () => {
    let shouldThrow = true
    const fn = vi.fn((n) => {
      if (shouldThrow) throw new Error('boom')
      return n
    })
    const memoized = memoize(fn)
    expect(() => memoized(1)).toThrow('boom')
    expect(memoized.size).toBe(0) // nothing stored on the throw path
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
    expect(p1).toBe(p2) // same in-flight promise, not a re-invocation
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
