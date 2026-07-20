import { describe, expect, it, vi } from 'vitest'
import { expectDeterministic } from '#test-helpers'
import { createCounter, createToggle, once } from '../src/index.js'

describe('createCounter', () => {
  describe('correctness', () => {
    it('increments and decrements by step', () => {
      const c = createCounter(10, 5)
      expect(c.inc()).toBe(15)
      expect(c.inc()).toBe(20)
      expect(c.dec()).toBe(15)
      expect(c.value()).toBe(15)
    })
    it('defaults to start 0, step 1', () => {
      const c = createCounter()
      expect(c.inc()).toBe(1)
      expect(c.inc()).toBe(2)
      expect(c.dec()).toBe(1)
      expect(c.value()).toBe(1)
    })
    it('every mutator return value agrees with value()', () => {
      const c = createCounter(3, 4)
      expect(c.inc()).toBe(c.value())
      expect(c.dec()).toBe(c.value())
      expect(c.reset()).toBe(c.value())
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('supports a negative step', () => {
      const c = createCounter(0, -1)
      expect(c.inc()).toBe(-1)
      expect(c.inc()).toBe(-2)
      expect(c.dec()).toBe(-1)
    })
    it('supports a decimal step', () => {
      const c = createCounter(0, 0.5)
      expect(c.inc()).toBe(0.5)
      expect(c.inc()).toBe(1)
    })
    it('supports a zero step (inc/dec become no-ops that still report the value)', () => {
      const counter = createCounter(3, 0)
      expect(counter.inc()).toBe(3)
      expect(counter.dec()).toBe(3)
      expect(counter.reset()).toBe(3)
      expect(counter.value()).toBe(3)
    })
    it('reset returns to a non-zero start, not to 0', () => {
      const c = createCounter(7, 2)
      c.inc()
      c.inc()
      expect(c.value()).toBe(11)
      expect(c.reset()).toBe(7)
      expect(c.value()).toBe(7)
      // continues from start after reset
      expect(c.inc()).toBe(9)
    })
  })

  describe('encapsulation & independence', () => {
    it('two instances do not share state', () => {
      const a = createCounter()
      const b = createCounter()
      a.inc()
      a.inc()
      expect(a.value()).toBe(2)
      expect(b.value()).toBe(0)
    })
    it('exposes only the documented methods (state is private)', () => {
      const c = createCounter(5)
      expect(Object.keys(c).sort()).toEqual(['dec', 'inc', 'reset', 'value'])
    })
    it('value() is deterministic between mutations', () => {
      const c = createCounter(4)
      c.inc()
      expectDeterministic(c.value)
    })
  })
})

describe('once', () => {
  describe('correctness', () => {
    it('runs the wrapped function a single time', () => {
      const fn = vi.fn(() => 'ready')
      const wrapped = once(fn)
      expect(wrapped()).toBe('ready')
      expect(wrapped()).toBe('ready')
      expect(wrapped()).toBe('ready')
      expect(fn).toHaveBeenCalledTimes(1)
    })
    it('forwards args and this on the first call', () => {
      const wrapped = once(function (a, b) {
        return a + b + this.base
      })
      expect(wrapped.call({ base: 100 }, 2, 3)).toBe(105)
    })
    it('forwards ALL arguments, not just the first', () => {
      const fn = vi.fn((...args) => args.reduce((a, b) => a + b, 0))
      const wrapped = once(fn)
      expect(wrapped(1, 2, 3, 4)).toBe(10)
      expect(fn).toHaveBeenCalledWith(1, 2, 3, 4)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('caches an undefined first result and ignores later args (flag, not null-check)', () => {
      const fn = vi.fn((x) => x)
      const wrapped = once(fn)
      expect(wrapped(undefined)).toBeUndefined()
      expect(wrapped('later')).toBeUndefined()
      expect(fn).toHaveBeenCalledTimes(1)
    })
    it('returns the IDENTICAL cached reference for an object result', () => {
      const wrapped = once(() => ({ id: 1 }))
      const first = wrapped()
      const second = wrapped()
      expect(second).toBe(first)
    })
    it('makes exactly one attempt even when the first call throws', () => {
      // The `called` flag is set BEFORE invoking fn, so a throwing first call is not
      // retried. The error surfaces once; later calls return the (never-assigned)
      // cached result. Pinned deliberately — see SOLUTION.md for the retry/rethrow
      // alternatives and why "one attempt" is the contract here.
      const fn = vi.fn(() => {
        throw new Error('boom')
      })
      const wrapped = once(fn)
      expect(() => wrapped()).toThrow('boom')
      expect(wrapped()).toBeUndefined()
      expect(fn).toHaveBeenCalledTimes(1)
    })
    it('prevents reentrant execution (a recursive call does not re-enter fn)', () => {
      // Setting the flag before the call is what stops an fn that calls its own wrapper
      // from recursing forever; the inner call sees the not-yet-assigned result.
      let wrapped
      const fn = vi.fn(() => {
        expect(wrapped()).toBeUndefined()
        return 'ready'
      })
      wrapped = once(fn)
      expect(wrapped()).toBe('ready')
      expect(wrapped()).toBe('ready')
      expect(fn).toHaveBeenCalledTimes(1)
    })
    it('the wrapper exposes no own enumerable state', () => {
      expect(Object.keys(once(() => undefined))).toEqual([])
    })
    it('ignores the receiver on later calls', () => {
      const wrapped = once(function () {
        return this.base
      })
      expect(wrapped.call({ base: 'a' })).toBe('a')
      expect(wrapped.call({ base: 'b' })).toBe('a')
    })
  })

  describe('independence', () => {
    it('two wrappers over the same fn cache independently', () => {
      const fn = vi.fn((x) => x)
      const w1 = once(fn)
      const w2 = once(fn)
      expect(w1('one')).toBe('one')
      expect(w2('two')).toBe('two')
      expect(fn).toHaveBeenCalledTimes(2)
    })
  })
})

describe('createToggle', () => {
  describe('correctness', () => {
    it('flips and reports state', () => {
      const t = createToggle()
      expect(t.value()).toBe(false)
      expect(t.toggle()).toBe(true)
      expect(t.toggle()).toBe(false)
    })
    it('honors a boolean initial value', () => {
      const t = createToggle(true)
      expect(t.value()).toBe(true)
      expect(t.toggle()).toBe(false)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('coerces the initial argument through Boolean', () => {
      expect(createToggle(1).value()).toBe(true)
      expect(createToggle(0).value()).toBe(false)
      expect(createToggle('x').value()).toBe(true)
    })
    it('set() coerces truthy values to true', () => {
      const t = createToggle()
      expect(t.set(1)).toBe(true)
      expect(t.set('anything')).toBe(true)
      expect(t.set([])).toBe(true)
      expect(t.value()).toBe(true)
    })
    it('set() coerces falsy values to false', () => {
      const t = createToggle(true)
      expect(t.set(0)).toBe(false)
      expect(t.set('')).toBe(false)
      expect(t.set(null)).toBe(false)
      expect(t.set(Number.NaN)).toBe(false)
      expect(t.value()).toBe(false)
    })
  })

  describe('encapsulation & independence', () => {
    it('two instances do not share state', () => {
      const a = createToggle()
      const b = createToggle()
      a.toggle()
      expect(a.value()).toBe(true)
      expect(b.value()).toBe(false)
    })
    it('exposes only the documented methods (state is private)', () => {
      const t = createToggle()
      expect(Object.keys(t).sort()).toEqual(['set', 'toggle', 'value'])
    })
    it('value() is deterministic between mutations', () => {
      const t = createToggle()
      t.toggle()
      expectDeterministic(t.value)
    })
  })
})
