import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { debounce } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('debounce — correctness (trailing edge)', () => {
  it('collapses a burst into a single trailing invocation with the last args', () => {
    const fn = vi.fn((x) => x)
    const d = debounce(fn, 100)
    d('a')
    d('b')
    d('c')
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('c')
  })

  it('runs again for a second, separate burst after the first settles', () => {
    const fn = vi.fn((x) => x)
    const d = debounce(fn, 100)
    d('first')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    d('second')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('second')
  })

  it('returns the most recent actual result of fn (undefined before the first fire)', () => {
    const fn = vi.fn((x) => x.toUpperCase())
    const d = debounce(fn, 100)
    expect(d('a')).toBeUndefined() // nothing has fired yet
    vi.advanceTimersByTime(100) // trailing fires with 'a'
    expect(d('b')).toBe('A') // returns previous result while scheduling 'b'
    vi.advanceTimersByTime(100)
    expect(d('c')).toBe('B')
  })
})

describe('debounce — boundary timing', () => {
  it('fires exactly at the boundary: wait-1 does not fire, +1 does', () => {
    const fn = vi.fn()
    const d = debounce(fn, 100)
    d('x')
    vi.advanceTimersByTime(99)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('a call arriving mid-wait resets the timer — only true quiet fires', () => {
    const fn = vi.fn((x) => x)
    const d = debounce(fn, 100)
    d('a')
    vi.advanceTimersByTime(60)
    d('b') // resets the clock at t=60
    vi.advanceTimersByTime(60) // 60ms since 'b' — not quiet long enough
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(40) // now 100ms since 'b'
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('b')
  })
})

describe('debounce — leading edge', () => {
  it('leading:true fires immediately on the first call, then trailing with the LAST args', () => {
    const fn = vi.fn((x) => x)
    const d = debounce(fn, 100, { leading: true })
    d('a')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('a')
    d('b') // a subsequent call in the burst owes a trailing invocation
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('leading:true returns fn’s result synchronously on the leading call', () => {
    const fn = vi.fn((x) => x * 2)
    const d = debounce(fn, 100, { leading: true })
    expect(d(5)).toBe(10)
  })

  it('leading:true on an isolated call does not fire again on the trailing edge', () => {
    const fn = vi.fn()
    const d = debounce(fn, 100, { leading: true })
    d('solo')
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('debounce — control methods (cancel / flush / pending)', () => {
  it('pending() is true while a trailing call is scheduled, false after it fires', () => {
    const fn = vi.fn()
    const d = debounce(fn, 100)
    expect(d.pending()).toBe(false)
    d('x')
    expect(d.pending()).toBe(true)
    vi.advanceTimersByTime(100)
    expect(d.pending()).toBe(false)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('cancel() discards the pending call; the next call starts a fresh burst', () => {
    const fn = vi.fn((x) => x)
    const d = debounce(fn, 100)
    d('a')
    expect(d.pending()).toBe(true)
    d.cancel()
    expect(d.pending()).toBe(false)
    vi.advanceTimersByTime(100)
    expect(fn).not.toHaveBeenCalled()

    d('b')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('cancel() clears a trailing call that was armed after a leading fire', () => {
    const fn = vi.fn((x) => x)
    const d = debounce(fn, 100, { leading: true })
    d('a') // leading fire
    expect(fn).toHaveBeenCalledTimes(1)
    d('b') // arms a trailing invocation
    expect(d.pending()).toBe(true)
    d.cancel()
    expect(d.pending()).toBe(false)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1) // trailing dropped
  })

  it('flush() invokes the pending call now, returns its result, and clears the timer', () => {
    const fn = vi.fn((x) => x * 2)
    const d = debounce(fn, 100)
    d(5)
    expect(d.pending()).toBe(true)
    expect(d.flush()).toBe(10)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(d.pending()).toBe(false)
    // The scheduled timer was cleared — no double fire.
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('flush() with nothing pending is a no-op returning the last result', () => {
    const fn = vi.fn((x) => x * 2)
    const d = debounce(fn, 100)
    d(3)
    d.flush() // → 6, now nothing pending
    expect(d.flush()).toBe(6)
    expect(fn).toHaveBeenCalledTimes(1)
  })
})

describe('debounce — this-binding & purity', () => {
  it('forwards `this` and the last args to the trailing invocation', () => {
    const fn = vi.fn(function (n) {
      return n + this.base
    })
    const obj = { base: 100, run: debounce(fn, 100) }
    obj.run(1)
    obj.run(5)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveReturnedWith(105)
  })

  it('this-binding works when invoked as an object method', () => {
    const fn = vi.fn(function () {
      return this.id
    })
    const obj = { id: 'obj-1', ping: debounce(fn, 50) }
    obj.ping()
    vi.advanceTimersByTime(50)
    expect(fn).toHaveReturnedWith('obj-1')
  })

  it('does not mutate a (frozen) argument object it forwards', () => {
    const fn = vi.fn((o) => o.n)
    const d = debounce(fn, 100)
    const arg = deepFreeze({ n: 7 })
    d(arg)
    expect(() => vi.advanceTimersByTime(100)).not.toThrow()
    expect(fn).toHaveReturnedWith(7)
  })
})
