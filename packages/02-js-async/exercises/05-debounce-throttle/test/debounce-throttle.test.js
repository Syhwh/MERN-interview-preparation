import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce, throttle } from '../src/index.js'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('debounce & throttle — normal cases', () => {
  it('debounce fires exactly at the wait boundary, not before', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced() // t=0
    vi.advanceTimersByTime(99)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1) // t=100
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('collapses a burst into one trailing invocation with the LAST call\'s args', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced('a') // t=0
    vi.advanceTimersByTime(50)
    debounced('b') // t=50 — restarts the wait
    vi.advanceTimersByTime(99) // t=149
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1) // t=150 = last call + 100
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('b')
  })

  it('two bursts separated by more than waitMs produce two invocations', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced('first')
    vi.advanceTimersByTime(100)
    debounced('second')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenNthCalledWith(1, 'first')
    expect(fn).toHaveBeenNthCalledWith(2, 'second')
  })

  it('leading: true invokes immediately on the first call of a burst', () => {
    const fn = vi.fn((x) => x * 2)
    const debounced = debounce(fn, 100, { leading: true, trailing: false })
    expect(debounced(5)).toBe(10) // immediate, and returns the fresh result
    expect(fn).toHaveBeenCalledTimes(1)
    debounced(6)
    debounced(7)
    vi.advanceTimersByTime(200)
    expect(fn).toHaveBeenCalledTimes(1) // trailing disabled — burst tail dropped
    debounced(8) // new burst → leading fires again
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith(8)
  })

  it('leading + trailing: multiple calls fire both edges, trailing gets last args', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100, { leading: true, trailing: true })
    debounced('lead')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('lead')
    debounced('mid')
    debounced('tail')
    vi.advanceTimersByTime(100)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('tail')
  })

  it('returns the result of the most recent actual invocation (undefined before any)', () => {
    let n = 0
    const debounced = debounce(() => ++n, 100)
    expect(debounced()).toBeUndefined() // nothing invoked yet
    vi.advanceTimersByTime(100) // invocation #1
    expect(debounced()).toBe(1) // stale result from invocation #1
    vi.advanceTimersByTime(100) // invocation #2
    expect(debounced()).toBe(2)
  })

  it('throttle fires the leading edge immediately and at most once per wait', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    throttled(1) // t=0 → leading fire
    expect(fn).toHaveBeenCalledTimes(1)
    for (let t = 10; t <= 90; t += 10) {
      vi.advanceTimersByTime(10)
      throttled(t)
    }
    expect(fn).toHaveBeenCalledTimes(1) // still within the window
    vi.advanceTimersByTime(10) // t=100
    expect(fn).toHaveBeenCalledTimes(2) // trailing fire
    expect(fn).toHaveBeenLastCalledWith(90) // last call's args
  })

  it('throttle under constant calls invokes once per window', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)
    for (let t = 0; t < 350; t += 25) {
      throttled(t)
      vi.advanceTimersByTime(25)
    }
    vi.advanceTimersByTime(100)
    // Fires at t=0 (leading), then once per 100ms window: 100, 200, 300, + trailing.
    expect(fn.mock.calls.length).toBeGreaterThanOrEqual(4)
    expect(fn.mock.calls.length).toBeLessThanOrEqual(5)
  })
})

describe('debounce & throttle — edge cases', () => {
  it('leading + trailing with a SINGLE call fires exactly once (no trailing echo)', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100, { leading: true, trailing: true })
    debounced('only')
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(1) // one call in the burst → no trailing fire
  })

  it('maxWaitMs guarantees an invocation mid-burst under constant calls', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100, { maxWaitMs: 200 })
    for (let t = 0; t < 200; t += 50) {
      debounced(t)
      vi.advanceTimersByTime(50)
    }
    // Calls at 0,50,100,150 — never 100ms quiet, but maxWait forces a fire at t=200.
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(150)
  })

  it('maxWaitMs keeps firing every maxWait while the burst never goes quiet', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100, { maxWaitMs: 200 })
    for (let t = 0; t < 600; t += 50) {
      debounced(t)
      vi.advanceTimersByTime(50)
    }
    expect(fn).toHaveBeenCalledTimes(3) // t=200, t=400, t=600
  })

  it('without maxWaitMs a never-quiet burst never fires', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    for (let t = 0; t < 1000; t += 50) {
      debounced()
      vi.advanceTimersByTime(50)
    }
    expect(fn).not.toHaveBeenCalled()
  })

  it('cancel() discards the pending invocation', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced()
    expect(debounced.pending()).toBe(true)
    debounced.cancel()
    expect(debounced.pending()).toBe(false)
    vi.advanceTimersByTime(1000)
    expect(fn).not.toHaveBeenCalled()
  })

  it('cancel() then call again starts a fresh burst (leading fires immediately)', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100, { leading: true })
    debounced('a') // leading fire
    debounced('b') // same burst — no fire
    expect(fn).toHaveBeenCalledTimes(1)
    debounced.cancel()
    debounced('c') // fresh burst → leading fires again, immediately
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('c')
  })

  it('flush() invokes the pending call immediately and returns its result', () => {
    const fn = vi.fn((x) => x * 10)
    const debounced = debounce(fn, 100)
    debounced(7)
    expect(fn).not.toHaveBeenCalled()
    expect(debounced.flush()).toBe(70)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(debounced.pending()).toBe(false)
    vi.advanceTimersByTime(1000)
    expect(fn).toHaveBeenCalledTimes(1) // the flushed call does not fire again
  })

  it('flush() with nothing pending is a no-op that returns the last result', () => {
    const fn = vi.fn((x) => x + 1)
    const debounced = debounce(fn, 100)
    expect(debounced.flush()).toBeUndefined() // never invoked
    expect(fn).not.toHaveBeenCalled()
    debounced(1)
    vi.advanceTimersByTime(100) // invoked normally → result 2
    expect(debounced.flush()).toBe(2)
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('pending() tracks the full lifecycle', () => {
    const debounced = debounce(() => {}, 100)
    expect(debounced.pending()).toBe(false)
    debounced()
    expect(debounced.pending()).toBe(true)
    vi.advanceTimersByTime(100)
    expect(debounced.pending()).toBe(false)
  })

  it('the trailing invocation uses the LAST call\'s `this`', () => {
    const seen = []
    const record = debounce(function (tag) {
      seen.push(`${this.name}:${tag}`)
    }, 100)
    const alpha = { name: 'alpha', record }
    const beta = { name: 'beta', record }
    alpha.record('x')
    beta.record('y')
    vi.advanceTimersByTime(100)
    expect(seen).toEqual(['beta:y'])
  })

  it('works as an object method (`this` bound through the call site)', () => {
    const results = []
    const counter = {
      step: 3,
      bump: debounce(function (n) {
        results.push(n * this.step)
      }, 100),
    }
    counter.bump(5)
    vi.advanceTimersByTime(100)
    expect(results).toEqual([15])
  })

  it('a system-time jump without timer ticks fires nothing (timer-driven, not Date-polled)', () => {
    const fn = vi.fn()
    const debounced = debounce(fn, 100)
    debounced()
    vi.setSystemTime(Date.now() + 10 * 60_000) // clock jumps 10 minutes, no timers ran
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(100) // the scheduled timer finally ticks
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('throttle with leading: false delays the first invocation to the wait boundary', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100, { leading: false })
    throttled('a')
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(99)
    expect(fn).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('a')
  })

  it('throttle with trailing: false drops the tail of the burst', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100, { trailing: false })
    throttled(1) // leading fire
    throttled(2)
    throttled(3)
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(1)
  })
})
