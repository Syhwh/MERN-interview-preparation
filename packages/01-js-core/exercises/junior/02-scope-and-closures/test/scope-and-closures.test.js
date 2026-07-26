import { describe, expect, it, vi } from 'vitest'
import { makeCounter, makeIndexReporters, once } from '../src/index.js'

describe('makeCounter', () => {
  it('counts up by one on each call', () => {
    const next = makeCounter()
    expect(next()).toBe(1)
    expect(next()).toBe(2)
    expect(next()).toBe(3)
  })
  it('starts from the given start value', () => {
    const next = makeCounter(10)
    expect(next()).toBe(11)
    expect(next()).toBe(12)
  })
  it('gives each counter its OWN independent state', () => {
    // The teaching point: state must live in the closure, not be shared. A module-level
    // count would make these two interfere.
    const a = makeCounter()
    const b = makeCounter()
    a()
    a()
    expect(a()).toBe(3)
    expect(b()).toBe(1)
  })
})

describe('once', () => {
  it('calls the wrapped function only the first time', () => {
    const fn = vi.fn(() => 42)
    const wrapped = once(fn)
    wrapped()
    wrapped()
    wrapped()
    expect(fn).toHaveBeenCalledTimes(1)
  })
  it('returns the cached first result on every call', () => {
    const wrapped = once(() => Math.random())
    const first = wrapped()
    expect(wrapped()).toBe(first)
    expect(wrapped()).toBe(first)
  })
  it('forwards the first call arguments to the wrapped function', () => {
    const add = vi.fn((a, b) => a + b)
    const wrapped = once(add)
    expect(wrapped(2, 3)).toBe(5)
  })
  it('ignores later arguments and keeps returning the first result', () => {
    const wrapped = once((n) => n * 2)
    expect(wrapped(5)).toBe(10)
    expect(wrapped(100)).toBe(10)
  })
  it('caches an undefined result and still calls fn only once', () => {
    // A `result === undefined` guard would wrongly re-run fn here.
    const fn = vi.fn(() => undefined)
    const wrapped = once(fn)
    expect(wrapped()).toBeUndefined()
    expect(wrapped()).toBeUndefined()
    expect(fn).toHaveBeenCalledTimes(1)
  })
  it('does not retry fn when the first call throws', () => {
    const error = new Error('initialization failed')
    const fn = vi.fn(() => {
      throw error
    })
    const wrapped = once(fn)

    expect(() => wrapped()).toThrow(error)

    // The result of a later call is deliberately irrelevant here. Whether it returns the
    // empty result slot or rethrows the cached error, it must never invoke fn a second time.
    try {
      wrapped()
    } catch {
      // A cached rethrow still satisfies the at-most-once contract.
    }

    expect(fn).toHaveBeenCalledTimes(1)
  })
  it('keeps separate state for wrappers created from the same function', () => {
    const double = vi.fn((n) => n * 2)
    const first = once(double)
    const second = once(double)

    expect(first(2)).toBe(4)
    expect(second(3)).toBe(6)
    expect(double).toHaveBeenCalledTimes(2)
  })
})

describe('makeIndexReporters', () => {
  it('returns one function per index', () => {
    expect(makeIndexReporters(3)).toHaveLength(3)
  })
  it('each function reports its OWN index — the block-scope lesson', () => {
    // With `var` in the loop, every closure shares one `i` and returns 3. `let` gives
    // each iteration its own `i`, so they return 0, 1, 2 respectively.
    const reporters = makeIndexReporters(3)
    expect(reporters.map((fn) => fn())).toEqual([0, 1, 2])
  })
  it('returns an empty array for a count of 0', () => {
    expect(makeIndexReporters(0)).toEqual([])
  })
})
