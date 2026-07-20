import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce, throttle } from '../src/index.js'

// Timer-driven scheduling only — every test runs on virtual time, never a real
// sleep. `vi.setSystemTime` is used to prove the wrapper reacts to timer ticks,
// not to `Date.now()` polling.
beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('debounce', () => {
  describe('correctness — exact boundary & burst collapse', () => {
    it('fires exactly at the wait boundary, not one tick before', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100)
      debounced() // t=0
      vi.advanceTimersByTime(99)
      expect(fn).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1) // t=100
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('collapses a burst into one trailing invocation carrying the LAST args', () => {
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

    it('re-arms for the REMAINING wait after each intra-burst call (not a fresh full wait per call)', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100)
      debounced('a') // t=0
      vi.advanceTimersByTime(40)
      debounced('b') // t=40
      vi.advanceTimersByTime(40)
      debounced('c') // t=80 — quiet must be measured from here
      vi.advanceTimersByTime(99) // t=179
      expect(fn).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1) // t=180 = 80 + 100
      expect(fn).toHaveBeenCalledTimes(1)
      expect(fn).toHaveBeenCalledWith('c')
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

    it('a never-quiet burst (no maxWaitMs) never fires', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100)
      for (let t = 0; t < 1000; t += 50) {
        debounced()
        vi.advanceTimersByTime(50)
      }
      expect(fn).not.toHaveBeenCalled()
    })
  })

  describe('leading / trailing edges', () => {
    it('leading: true invokes immediately on the first call of a burst and returns the fresh result', () => {
      const fn = vi.fn((x) => x * 2)
      const debounced = debounce(fn, 100, { leading: true, trailing: false })
      expect(debounced(5)).toBe(10) // immediate, fresh result
      expect(fn).toHaveBeenCalledTimes(1)
      debounced(6)
      debounced(7)
      vi.advanceTimersByTime(200)
      expect(fn).toHaveBeenCalledTimes(1) // trailing disabled — burst tail dropped
      debounced(8) // new burst → leading fires again
      expect(fn).toHaveBeenCalledTimes(2)
      expect(fn).toHaveBeenLastCalledWith(8)
    })

    it('leading + trailing: multiple calls fire BOTH edges, trailing gets the last args', () => {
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

    it('leading + trailing with a SINGLE call fires exactly once (no phantom trailing echo)', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100, { leading: true, trailing: true })
      debounced('only')
      expect(fn).toHaveBeenCalledTimes(1)
      vi.advanceTimersByTime(500)
      expect(fn).toHaveBeenCalledTimes(1) // one call in the burst → no trailing fire
    })
  })

  describe('maxWaitMs', () => {
    it('guarantees one invocation mid-burst under constant calls', () => {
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

    it('keeps firing every maxWaitMs while the burst never goes quiet', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100, { maxWaitMs: 200 })
      for (let t = 0; t < 600; t += 50) {
        debounced(t)
        vi.advanceTimersByTime(50)
      }
      expect(fn).toHaveBeenCalledTimes(3) // t=200, t=400, t=600
    })
  })

  describe('return value & staleness', () => {
    it('returns the result of the most recent actual invocation (undefined before any)', () => {
      let n = 0
      const debounced = debounce(() => ++n, 100)
      expect(debounced()).toBeUndefined() // nothing invoked yet
      vi.advanceTimersByTime(100) // invocation #1
      expect(debounced()).toBe(1) // stale result from invocation #1
      vi.advanceTimersByTime(100) // invocation #2
      expect(debounced()).toBe(2)
    })
  })

  describe('cancel / flush / pending', () => {
    it('cancel() discards the pending invocation and clears pending()', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100)
      debounced()
      expect(debounced.pending()).toBe(true)
      expect(debounced.cancel()).toBeUndefined() // cancel returns nothing
      expect(debounced.pending()).toBe(false)
      vi.advanceTimersByTime(1000)
      expect(fn).not.toHaveBeenCalled()
    })

    it('cancel() then call again starts a FRESH burst (leading fires immediately)', () => {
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

    it('flush() invokes the pending call immediately, returns its result, and does not double-fire', () => {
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

    it('flush() delivers the pending TRAILING result under leading + trailing', () => {
      const fn = vi.fn((x) => x * 10)
      const debounced = debounce(fn, 100, { leading: true, trailing: true })
      expect(debounced(1)).toBe(10) // leading fire
      debounced(2) // pending trailing
      expect(debounced.flush()).toBe(20) // trailing flushed with last args
      expect(fn.mock.calls).toEqual([[1], [2]])
      expect(debounced.pending()).toBe(false)
    })

    it('flush() with nothing pending is a no-op returning the last result', () => {
      const fn = vi.fn((x) => x + 1)
      const debounced = debounce(fn, 100)
      expect(debounced.flush()).toBeUndefined() // never invoked
      expect(fn).not.toHaveBeenCalled()
      debounced(1)
      vi.advanceTimersByTime(100) // invoked normally → result 2
      expect(debounced.flush()).toBe(2) // nothing pending → last result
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
  })

  describe('this-binding', () => {
    it('the trailing invocation sees the LAST call\'s `this`', () => {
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

    it('works as an object method (`this` forwarded through the call site)', () => {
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
  })

  describe('determinism, reentrancy & no-leak', () => {
    it('two identical burst sequences produce identical invocations (no leaked state across bursts)', () => {
      const runBurst = () => {
        const calls = []
        const debounced = debounce((x) => calls.push(x), 100)
        debounced('a')
        vi.advanceTimersByTime(50)
        debounced('b')
        vi.advanceTimersByTime(100)
        return calls
      }
      expect(runBurst()).toEqual(runBurst())
    })

    it('a trailing invocation that re-schedules the wrapper keeps firing cleanly (reentrancy)', () => {
      const seen = []
      let debounced
      debounced = debounce((x) => {
        seen.push(x)
        if (x < 3) debounced(x + 1) // re-enter from inside the invocation
      }, 100)
      debounced(1)
      vi.advanceTimersByTime(100) // fires 1, schedules 2
      expect(seen).toEqual([1])
      expect(debounced.pending()).toBe(true)
      vi.advanceTimersByTime(100) // fires 2, schedules 3
      expect(seen).toEqual([1, 2])
      vi.advanceTimersByTime(100) // fires 3
      expect(seen).toEqual([1, 2, 3])
      expect(debounced.pending()).toBe(false) // no dangling timer left behind
    })

    it('cancel() releases the pending timer (no invocation ever leaks out)', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100, { maxWaitMs: 200 })
      debounced('a')
      vi.advanceTimersByTime(50)
      debounced('b')
      debounced.cancel()
      expect(debounced.pending()).toBe(false)
      vi.advanceTimersByTime(10_000)
      expect(fn).not.toHaveBeenCalled()
    })
  })

  describe('system-clock independence', () => {
    it('a system-time jump without timer ticks fires nothing; the scheduled timer still fires', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100)
      debounced()
      vi.setSystemTime(Date.now() + 10 * 60_000) // clock jumps 10 minutes, no timers ran
      expect(fn).not.toHaveBeenCalled()
      vi.advanceTimersByTime(100) // the scheduled timer finally ticks
      expect(fn).toHaveBeenCalledTimes(1)
    })
  })

  describe('defined behavior for tricky options', () => {
    it('leading:false + trailing:false never invokes (both edges disabled)', () => {
      const fn = vi.fn()
      const debounced = debounce(fn, 100, { leading: false, trailing: false })
      debounced('a')
      debounced('b')
      vi.advanceTimersByTime(1000)
      expect(fn).not.toHaveBeenCalled()
      expect(debounced.flush()).toBeUndefined() // nothing to flush
    })
  })
})

describe('throttle', () => {
  describe('correctness', () => {
    it('fires the leading edge immediately and at most once per window, then a trailing fire with the last args', () => {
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

    it('under constant calls invokes once per window', () => {
      const fn = vi.fn()
      const throttled = throttle(fn, 100)
      for (let t = 0; t < 350; t += 25) {
        throttled(t)
        vi.advanceTimersByTime(25)
      }
      vi.advanceTimersByTime(100)
      // Leading at t=0, then once per 100ms window: 100, 200, 300, + trailing.
      expect(fn.mock.calls.length).toBeGreaterThanOrEqual(4)
      expect(fn.mock.calls.length).toBeLessThanOrEqual(5)
    })
  })

  describe('leading:false / trailing:false', () => {
    it('leading:false delays the first invocation to the wait boundary', () => {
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

    it('trailing:false drops the tail of the burst', () => {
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

  describe('equivalence to debounce', () => {
    // Pinned contract: throttle(fn, wait) IS debounce(fn, wait, {leading:true,
    // trailing:true, maxWaitMs:wait}). Feed both an identical call stream and assert
    // byte-for-byte identical invocation args — a second copy-pasted state machine
    // that drifts from the debounce semantics is caught here.
    it('produces the identical invocation stream as debounce with maxWaitMs === waitMs', () => {
      const tSpy = vi.fn()
      const dSpy = vi.fn()
      const t = throttle(tSpy, 100)
      const d = debounce(dSpy, 100, {
        leading: true,
        trailing: true,
        maxWaitMs: 100,
      })
      for (let i = 0; i < 10; i++) {
        t(i)
        d(i)
        vi.advanceTimersByTime(25)
      }
      vi.advanceTimersByTime(200)
      expect(tSpy.mock.calls).toEqual(dSpy.mock.calls)
    })
  })
})
