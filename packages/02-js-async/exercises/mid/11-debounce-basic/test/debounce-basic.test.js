import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('debounce — normal cases', () => {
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

  it('returns the most recent actual result of fn', () => {
    const fn = vi.fn((x) => x.toUpperCase())
    const d = debounce(fn, 100)
    expect(d('a')).toBeUndefined() // nothing has fired yet
    vi.advanceTimersByTime(100) // trailing fires with 'a'
    expect(d('b')).toBe('A') // returns previous result while scheduling 'b'
    vi.advanceTimersByTime(100)
    expect(d('c')).toBe('B')
  })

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
})

describe('debounce — edge cases', () => {
  it('fires exactly at the boundary: wait-1 does not fire, +1 does', () => {
    const fn = vi.fn()
    const d = debounce(fn, 100)
    d('x')
    vi.advanceTimersByTime(99)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('leading:true fires immediately on the first call of a burst', () => {
    const fn = vi.fn((x) => x)
    const d = debounce(fn, 100, { leading: true })
    d('a')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('a')
    d('b') // subsequent call in the burst owes a trailing invocation
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('leading:true on an isolated call does not fire again on the trailing edge', () => {
    const fn = vi.fn()
    const d = debounce(fn, 100, { leading: true })
    d('solo')
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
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

  it('flush() invokes the pending call now and returns its result', () => {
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

  it('this-binding works when invoked as an object method', () => {
    const fn = vi.fn(function () {
      return this.id
    })
    const obj = { id: 'obj-1', ping: debounce(fn, 50) }
    obj.ping()
    vi.advanceTimersByTime(50)
    expect(fn).toHaveReturnedWith('obj-1')
  })
})
