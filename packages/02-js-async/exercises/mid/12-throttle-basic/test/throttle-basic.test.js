import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { throttle } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('throttle — normal cases', () => {
  it('invokes immediately on the first call (leading edge)', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100)
    t('a')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('a')
  })

  it('suppresses calls inside the window and fires one trailing call with the last args', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100)
    t('a') // leading fire
    t('b') // suppressed
    t('c') // suppressed → last args wins
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('c')
  })

  it('returns the most recent actual result', () => {
    const fn = vi.fn((x) => x * 2)
    const t = throttle(fn, 100)
    expect(t(5)).toBe(10) // leading result
    expect(t(9)).toBe(10) // suppressed → still the last result
  })
})

describe('throttle — edge cases', () => {
  it('trailing:false suppresses the trailing call entirely', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100, { trailing: false })
    t('a') // leading fire
    t('b') // suppressed, no trailing
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('fires the trailing call exactly at the boundary: wait-1 no, +1 yes', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100)
    t('a')
    t('b') // pending trailing
    vi.advanceTimersByTime(99)
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('opens a fresh window: a call after the window fires immediately again', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100, { trailing: false })
    t('a') // leading fire
    vi.advanceTimersByTime(100) // window closes, nothing pending
    t('b') // new leading fire
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('cancel() drops the pending trailing call; a later call fires fresh', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100)
    t('a') // leading fire
    t('b') // pending trailing
    t.cancel()
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(1) // trailing dropped

    t('c') // window was reset → leading fire
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('c')
  })

  it('preserves `this` on both the leading and trailing invocations', () => {
    const fn = vi.fn(function (n) {
      return n + this.base
    })
    const obj = { base: 100, run: throttle(fn, 100) }
    obj.run(1) // leading, this = obj
    obj.run(5) // suppressed, this captured for trailing
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveNthReturnedWith(1, 101)
    expect(fn).toHaveNthReturnedWith(2, 105)
  })
})
