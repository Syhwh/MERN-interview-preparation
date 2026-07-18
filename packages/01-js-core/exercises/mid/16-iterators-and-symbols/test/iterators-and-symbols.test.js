import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { NumberRange, take, toArray } from '../src/index.js'

describe('NumberRange', () => {
  describe('correctness — plugs into every consumer of the protocol', () => {
    it('works with spread', () => {
      expect([...new NumberRange(0, 5)]).toEqual([0, 1, 2, 3, 4])
    })

    it('works with for...of', () => {
      const seen = []
      for (const n of new NumberRange(1, 4)) seen.push(n)
      expect(seen).toEqual([1, 2, 3])
    })

    it('works with Array.from and destructuring', () => {
      expect(Array.from(new NumberRange(0, 3))).toEqual([0, 1, 2])
      const [first, second] = new NumberRange(10, 20, 5)
      expect(first).toBe(10)
      expect(second).toBe(15)
    })

    it('respects a positive step greater than 1', () => {
      expect([...new NumberRange(0, 10, 3)]).toEqual([0, 3, 6, 9])
      expect([...new NumberRange(2, 11, 2)]).toEqual([2, 4, 6, 8, 10])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('an empty range (start >= end, positive step) yields nothing', () => {
      expect([...new NumberRange(5, 5)]).toEqual([])
      expect([...new NumberRange(10, 0)]).toEqual([])
    })

    it('a negative step counts downward with an exclusive end', () => {
      expect([...new NumberRange(5, 0, -1)]).toEqual([5, 4, 3, 2, 1])
      expect([...new NumberRange(10, 0, -3)]).toEqual([10, 7, 4, 1])
    })

    it('a fractional step is honored exactly', () => {
      expect([...new NumberRange(0, 1, 0.25)]).toEqual([0, 0.25, 0.5, 0.75])
    })

    it('a zero step throws a RangeError (no infinite iteration)', () => {
      expect(() => new NumberRange(0, 5, 0)).toThrow(RangeError)
    })
  })

  describe('iteration protocol', () => {
    it('exposes [Symbol.iterator] as a method returning an iterator', () => {
      const r = new NumberRange(0, 3)
      expect(typeof r[Symbol.iterator]).toBe('function')
      const iterator = r[Symbol.iterator]()
      expect(typeof iterator.next).toBe('function')
      expect(iterator.next()).toEqual({ value: 0, done: false })
    })

    it('produces a FRESH, independent iterator on each call (re-iterable)', () => {
      const r = new NumberRange(0, 5)
      const it1 = r[Symbol.iterator]()
      expect(it1.next().value).toBe(0)
      expect(it1.next().value).toBe(1)
      // A second call hands back a brand-new cursor starting from the beginning...
      const it2 = r[Symbol.iterator]()
      expect(it2.next().value).toBe(0)
      // ...while it1 keeps its own independent position.
      expect(it1.next().value).toBe(2)
    })

    it('yields the same values when iterated twice', () => {
      const r = new NumberRange(0, 3)
      expect([...r]).toEqual([0, 1, 2])
      expect([...r]).toEqual([0, 1, 2])
    })
  })

  describe('laziness (CI-safe perf gate)', () => {
    it('does not materialize an enormous range up front', () => {
      // A non-lazy implementation that builds [0, 1e9) internally would OOM/time out;
      // a lazy generator constructs the range instantly and only produces on demand.
      const r = new NumberRange(0, 1e9)
      const iterator = r[Symbol.iterator]()
      expect(iterator.next().value).toBe(0)
      expect(iterator.next().value).toBe(1)
    })
  })

  describe('purity & determinism', () => {
    it('stores only start/end/step and does not mutate on iteration', () => {
      const r = deepFreeze(new NumberRange(0, 4, 1))
      expect([...r]).toEqual([0, 1, 2, 3])
      expect([...r]).toEqual([0, 1, 2, 3])
    })

    it('collecting the range is deterministic', () => {
      expectDeterministic(toArray, new NumberRange(0, 5))
    })
  })

  describe('independent-instance state', () => {
    it('distinct ranges iterate independently', () => {
      const a = new NumberRange(0, 3)
      const b = new NumberRange(10, 13)
      expect([...a]).toEqual([0, 1, 2])
      expect([...b]).toEqual([10, 11, 12])
    })
  })
})

describe('take', () => {
  describe('correctness', () => {
    it('returns the first n values of an iterable', () => {
      expect(take([10, 20, 30, 40], 2)).toEqual([10, 20])
      expect(take('hello', 3)).toEqual(['h', 'e', 'l'])
    })

    it('works on any iterable — Sets and generators too', () => {
      expect(take(new Set([1, 2, 3, 4]), 2)).toEqual([1, 2])
      function* naturals() {
        let i = 0
        while (true) yield i++
      }
      expect(take(naturals(), 4)).toEqual([0, 1, 2, 3])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('take(iterable, 0) returns an empty array', () => {
      expect(take(new NumberRange(0, 100), 0)).toEqual([])
    })

    it('a negative n returns an empty array', () => {
      expect(take([1, 2, 3], -1)).toEqual([])
    })

    it('n larger than the sequence returns the whole sequence', () => {
      expect(take(new NumberRange(0, 3), 10)).toEqual([0, 1, 2])
    })
  })

  describe('laziness (anti-pattern trap)', () => {
    it('stops early on an effectively-infinite range', () => {
      expect(take(new NumberRange(0, 1e9), 5)).toEqual([0, 1, 2, 3, 4])
    })

    it('pulls EXACTLY n values from the source and no more', () => {
      let pulled = 0
      function* counted() {
        let i = 0
        while (true) {
          pulled++
          yield i++
        }
      }
      expect(take(counted(), 3)).toEqual([0, 1, 2])
      expect(pulled).toBe(3)
    })
  })
})

describe('toArray', () => {
  describe('correctness', () => {
    it('collects any iterable', () => {
      expect(toArray(new NumberRange(1, 4))).toEqual([1, 2, 3])
      expect(toArray(new Set([1, 2, 2, 3]))).toEqual([1, 2, 3])
      expect(toArray('abc')).toEqual(['a', 'b', 'c'])
    })

    it('of an empty iterable is empty', () => {
      expect(toArray(new NumberRange(0, 0))).toEqual([])
      expect(toArray([])).toEqual([])
    })

    it('collects a generator', () => {
      function* g() {
        yield 'x'
        yield 'y'
      }
      expect(toArray(g())).toEqual(['x', 'y'])
    })
  })
})
