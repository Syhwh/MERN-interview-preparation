import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { throttle } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('throttle — correctness', () => {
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

  it('returns the most recent actual result (suppressed calls return the last one)', () => {
    const fn = vi.fn((x) => x * 2)
    const t = throttle(fn, 100)
    expect(t(5)).toBe(10) // leading result
    expect(t(9)).toBe(10) // suppressed → still the last result
  })
})

describe('throttle — window behavior', () => {
  it('the trailing call opens the next window (it counts as that window’s leading edge)', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100)
    t('a') // leading fire (1)
    t('b') // suppressed → trailing armed
    vi.advanceTimersByTime(100) // trailing 'b' fires (2) AND opens a fresh window
    expect(fn).toHaveBeenCalledTimes(2)
    t('c') // inside the window opened by the trailing fire → suppressed
    expect(fn).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(100) // trailing 'c' fires (3)
    expect(fn).toHaveBeenCalledTimes(3)
    expect(fn).toHaveBeenLastCalledWith('c')
  })

  it('opens a fresh leading edge after an idle window (trailing:false)', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100, { trailing: false })
    t('a') // leading fire
    vi.advanceTimersByTime(100) // window closes, nothing pending
    t('b') // new leading fire
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('b')
  })

  it('never exceeds one call per window under a steady stream', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100)
    // 10 calls spread 20ms apart across ~200ms.
    for (let i = 0; i < 10; i++) {
      t(i)
      vi.advanceTimersByTime(20)
    }
    vi.advanceTimersByTime(100) // let any pending trailing settle
    expect(fn.mock.calls.length).toBeLessThanOrEqual(4)
    expect(fn.mock.calls.length).toBeGreaterThanOrEqual(2)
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

  it('cancel() on an idle throttle is a harmless no-op', () => {
    const fn = vi.fn((x) => x)
    const t = throttle(fn, 100)
    expect(() => t.cancel()).not.toThrow()
    t('a') // still a fresh leading edge afterwards
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('a')
  })
})

describe('throttle — this-binding & purity', () => {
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

  it('does not mutate (frozen) argument objects it forwards on either edge', () => {
    const fn = vi.fn((o) => o.n)
    const t = throttle(fn, 100)
    const a = deepFreeze({ n: 1 })
    const b = deepFreeze({ n: 2 })
    t(a) // leading
    t(b) // suppressed → stored for the trailing edge
    expect(() => vi.advanceTimersByTime(100)).not.toThrow()
    expect(fn).toHaveNthReturnedWith(1, 1)
    expect(fn).toHaveNthReturnedWith(2, 2)
  })
})
