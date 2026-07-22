import { describe, expect, it, vi } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { compose, memoizeSimple, negate, pipe, tap } from '../src/index.js'

const inc = (n) => n + 1
const double = (n) => n * 2

describe('pipe', () => {
  describe('correctness', () => {
    it('applies functions left to right', () => {
      const clean = pipe(
        (s) => s.trim(),
        (s) => s.toLowerCase(),
        (s) => s.replace(/\s+/g, '-'),
      )
      expect(clean('  Hello World  ')).toBe('hello-world')
    })
    it('threads a numeric result through the chain', () => {
      expect(pipe(inc, double)(5)).toBe(12) // (5+1)*2
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('with no functions is the identity function', () => {
      expect(pipe()(99)).toBe(99)
      const obj = { a: 1 }
      expect(pipe()(obj)).toBe(obj)
    })
    it('with a single function just applies it', () => {
      expect(pipe(inc)(1)).toBe(2)
    })
    it('forwards ALL initial arguments to the first function only', () => {
      expect(pipe((a, b) => a + b, double)(3, 4)).toBe(14) // (3+4)*2
    })
    it('passes only the previous result to later functions', () => {
      const later = vi.fn(function (value) {
        return [value, arguments.length]
      })
      expect(pipe((a, b) => a + b, later)(3, 4)).toEqual([7, 1])
    })
  })

  describe('purity & quality', () => {
    it('does not mutate a value flowing through the pipeline', () => {
      const frozen = deepFreeze({ a: 1 })
      const out = pipe((x) => x)(frozen)
      expect(out).toBe(frozen)
    })
    it('is deterministic across repeated calls', () => {
      const p = pipe(inc, double)
      expectDeterministic(p, 5)
    })
  })
})

describe('compose', () => {
  describe('correctness', () => {
    it('applies functions right to left', () => {
      expect(compose(inc, double)(5)).toBe(11) // (5*2)+1
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('with no functions is the identity function', () => {
      expect(compose()(99)).toBe(99)
    })
    it('with a single function just applies it', () => {
      expect(compose(double)(3)).toBe(6)
    })
    it('forwards ALL initial arguments to the rightmost function', () => {
      expect(compose(double, (a, b) => a + b)(3, 4)).toBe(14)
    })
    it('passes only the previous result to later functions', () => {
      const later = vi.fn(function (value) {
        return [value, arguments.length]
      })
      expect(compose(later, (a, b) => a + b)(3, 4)).toEqual([7, 1])
    })
  })

  describe('anti-pattern trap', () => {
    it('composes in the opposite order to pipe', () => {
      // pipe(f, g) runs f then g; compose(f, g) runs g then f.
      const f = (n) => n + 1
      const g = (n) => n * 10
      expect(pipe(f, g)(2)).toBe(30) // (2+1)*10
      expect(compose(f, g)(2)).toBe(21) // (2*10)+1
    })
  })

  describe('purity & quality', () => {
    it('does not consume or reorder its functions across repeated invocations', () => {
      const composed = compose(inc, double)
      expect(composed(5)).toBe(11)
      expect(composed(5)).toBe(11)
      expect(composed(2)).toBe(5)
    })
  })
})

describe('memoizeSimple', () => {
  describe('correctness', () => {
    it('caches per distinct key, calling fn once per key', () => {
      const fn = vi.fn((n) => n * n)
      const square = memoizeSimple(fn)
      expect(square(4)).toBe(16)
      expect(square(4)).toBe(16)
      expect(fn).toHaveBeenCalledTimes(1)
      expect(square(5)).toBe(25)
      expect(fn).toHaveBeenCalledTimes(2)
    })
    it('distinguishes many different keys', () => {
      const fn = vi.fn((n) => n + 1)
      const memo = memoizeSimple(fn)
      expect([0, 1, 2].map(memo)).toEqual([1, 2, 3])
      expect(fn).toHaveBeenCalledTimes(3)
      memo(0)
      memo(1)
      expect(fn).toHaveBeenCalledTimes(3)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('caches a falsy/undefined result (membership by has, not truthiness)', () => {
      const fn = vi.fn(() => undefined)
      const memo = memoizeSimple(fn)
      expect(memo(1)).toBeUndefined()
      expect(memo(1)).toBeUndefined()
      expect(fn).toHaveBeenCalledTimes(1)
    })
    it('treats NaN as a single stable key (SameValueZero)', () => {
      const fn = vi.fn((n) => n)
      const memo = memoizeSimple(fn)
      memo(Number.NaN)
      memo(Number.NaN)
      expect(fn).toHaveBeenCalledTimes(1)
    })
    it('does not confuse a number key with its string form', () => {
      const fn = vi.fn((x) => typeof x)
      const memo = memoizeSimple(fn)
      expect(memo(1)).toBe('number')
      expect(memo('1')).toBe('string')
      expect(fn).toHaveBeenCalledTimes(2)
    })
    it('keys objects by reference identity', () => {
      const fn = vi.fn((value) => ({ value }))
      const memo = memoizeSimple(fn)
      const firstKey = { id: 1 }
      const secondKey = { id: 1 }

      const firstResult = memo(firstKey)
      expect(memo(firstKey)).toBe(firstResult)
      expect(memo(secondKey)).not.toBe(firstResult)
      expect(fn).toHaveBeenCalledTimes(2)
    })
    it('treats +0 and -0 as the same key (SameValueZero)', () => {
      const fn = vi.fn((value) => value)
      const memo = memoizeSimple(fn)
      memo(+0)
      memo(-0)
      expect(fn).toHaveBeenCalledTimes(1)
    })
  })

  describe('quality', () => {
    it('gives independent caches to independent memoized functions', () => {
      const a = memoizeSimple(vi.fn((n) => n + 1))
      const b = memoizeSimple(vi.fn((n) => n + 100))
      expect(a(1)).toBe(2)
      expect(b(1)).toBe(101)
    })
  })
})

describe('negate', () => {
  describe('correctness', () => {
    it('flips a predicate result', () => {
      const isEven = (n) => n % 2 === 0
      expect(negate(isEven)(3)).toBe(true)
      expect(negate(isEven)(4)).toBe(false)
    })
    it('forwards all arguments to the wrapped predicate', () => {
      const gt = (a, b) => a > b
      expect(negate(gt)(1, 2)).toBe(true)
      expect(negate(gt)(3, 2)).toBe(false)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('coerces a truthy/falsy result to a real boolean', () => {
      const truthy = () => 'yes'
      const falsy = () => 0
      expect(negate(truthy)()).toBe(false)
      expect(negate(falsy)()).toBe(true)
      expect(typeof negate(truthy)()).toBe('boolean')
    })
  })
})

describe('tap', () => {
  describe('correctness', () => {
    it('runs the side effect and returns the input', () => {
      const spy = vi.fn()
      const result = tap(spy)(42)
      expect(result).toBe(42)
      expect(spy).toHaveBeenCalledWith(42)
      expect(spy).toHaveBeenCalledTimes(1)
    })
  })

  describe('anti-pattern trap', () => {
    it('returns its input, NOT the return value of fn', () => {
      const result = tap(() => 'ignored')('kept')
      expect(result).toBe('kept')
    })
    it('returns the same reference and does not mutate a frozen value', () => {
      const frozen = deepFreeze({ a: 1 })
      const out = tap(() => { })(frozen)
      expect(out).toBe(frozen)
    })
  })
})
