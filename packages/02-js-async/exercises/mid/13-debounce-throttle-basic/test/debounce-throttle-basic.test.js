import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce, throttle } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('debounce — normal cases', () => {
  it('collapses a burst of calls into one trailing invocation', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced(1)
    debounced(2)
    debounced(3)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('fires with the arguments of the LAST call', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced('a')
    debounced('b')
    debounced('c')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('c')
  })

  it('forwards `this` from the last call', () => {
    const fn = vi.fn(function () {
      return this
    })
    const debounced = debounce(fn, 100)
    const ctx = { id: 'ctx' }
    debounced.call(ctx, 'x')
    vi.advanceTimersByTime(100)
    expect(fn.mock.instances[0]).toBe(ctx)
  })

  it('runs again for a second, separate burst', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced()
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    debounced()
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

describe('debounce — edge cases', () => {
  it('resets the timer when a call arrives mid-wait', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced('a')
    vi.advanceTimersByTime(60)
    debounced('b') // resets the clock
    vi.advanceTimersByTime(60) // 60ms since 'b' — not quiet long enough yet
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(40) // now 100ms since 'b'
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('fires exactly at the wait boundary, not before', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced()
    vi.advanceTimersByTime(99)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('cancel() drops the pending trailing call', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced('x')
    debounced.cancel()
    vi.advanceTimersByTime(500)
    expect(fn).not.toHaveBeenCalled()
  })

  it('cancel() on an idle debouncer is a harmless no-op, and a later call still fires', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    expect(() => debounced.cancel()).not.toThrow()
    debounced('after')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('after')
  })

  it('a fresh call after cancel() begins a new burst that fires normally', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced('a')
    debounced.cancel()
    vi.advanceTimersByTime(100)
    expect(fn).not.toHaveBeenCalled()
    debounced('b')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('keeps independent debouncers from interfering', () => {
    const f1 = vi.fn()
    const f2 = vi.fn()
    const d1 = debounce(f1, 100)
    const d2 = debounce(f2, 200)
    d1('a')
    d2('b')
    vi.advanceTimersByTime(100)
    expect(f1).toHaveBeenCalledTimes(1)
    expect(f2).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100)
    expect(f2).toHaveBeenCalledTimes(1)
  })
})

describe('throttle — normal cases', () => {
  it('fires on the leading edge immediately', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled('a')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('a')
  })

  it('rate-limits a burst to one leading + one trailing call', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled(1) // leading, fires now
    throttled(2) // inside window → schedules trailing
    throttled(3) // inside window → updates trailing args
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith(3) // trailing uses the latest args
  })

  it('allows another leading call after the window fully elapses', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled('first') // leading
    vi.advanceTimersByTime(200) // window passes with no further calls
    expect(fn).toHaveBeenCalledTimes(1)
    throttled('second') // fresh idle period → leading again
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('second')
  })
})

describe('throttle — edge cases', () => {
  it('a single call produces no trailing invocation', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled('once')
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('fires the trailing call exactly at the boundary: wait-1 no, +1 yes', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled('a') // leading
    throttled('b') // pending trailing
    vi.advanceTimersByTime(99)
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('does not exceed one call per window under a steady stream', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    // 10 calls spread 20ms apart across ~200ms.
    for (let i = 0; i < 10; i++) {
      throttled(i)
      vi.advanceTimersByTime(20)
    }
    vi.advanceTimersByTime(100) // let any pending trailing settle
    // Leading + roughly one per 100ms window — never 10.
    expect(fn.mock.calls.length).toBeLessThanOrEqual(4)
    expect(fn.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('forwards `this` on both the leading and trailing invocations', () => {
    const fn = vi.fn(function () {
      return this
    })
    const throttled = throttle(fn, 100)
    const ctx = { id: 'ctx' }
    throttled.call(ctx, 'a') // leading, this = ctx
    throttled.call(ctx, 'b') // suppressed, this captured for trailing
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn.mock.instances[0]).toBe(ctx)
    expect(fn.mock.instances[1]).toBe(ctx)
  })

  it('cancel() drops the pending trailing call', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled(1) // leading
    throttled(2) // schedules trailing
    throttled.cancel()
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(1) // only the leading survived
  })

  it('cancel() resets the window so the next call fires immediately as a fresh leading edge', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled('a') // leading
    throttled('b') // trailing armed
    throttled.cancel()
    throttled('c') // fresh idle → leading again, no wait
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('c')
  })

  it('cancel() on an idle throttle is a harmless no-op', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    expect(() => throttled.cancel()).not.toThrow()
    throttled('a')
    expect(fn).toHaveBeenCalledTimes(1)
  })
})
