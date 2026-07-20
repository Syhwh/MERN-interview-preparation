import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { chunk, enumerate, range, zip } from '../src/index.js'

// A one-shot source: can be iterated exactly once. Proves a helper grabs the
// iterator and advances it, rather than indexing or re-iterating.
function* oneShot(...values) {
  yield* values
}

describe('range', () => {
  describe('correctness', () => {
    it('yields ascending values up to (not including) end', () => {
      expect([...range(0, 5)]).toEqual([0, 1, 2, 3, 4])
      expect([...range(3, 6)]).toEqual([3, 4, 5])
    })
    it('honors a positive step', () => {
      expect([...range(2, 8, 2)]).toEqual([2, 4, 6])
      expect([...range(0, 10, 3)]).toEqual([0, 3, 6, 9])
    })
    it('counts down with a negative step', () => {
      expect([...range(5, 0, -1)]).toEqual([5, 4, 3, 2, 1])
      expect([...range(10, 0, -3)]).toEqual([10, 7, 4, 1])
      expect([...range(5, -5, -5)]).toEqual([5, 0])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('accepts a fractional step (only step === 0 is rejected)', () => {
      // 0.25/0.5 are exact in binary — no float drift in the assertion.
      expect([...range(0, 1, 0.25)]).toEqual([0, 0.25, 0.5, 0.75])
    })
    it('yields nothing when the direction contradicts the step', () => {
      expect([...range(5, 5)]).toEqual([])
      expect([...range(0, 0)]).toEqual([])
      expect([...range(0, 5, -1)]).toEqual([]) // start already past end going down
      expect([...range(5, 0, 1)]).toEqual([]) // start already past end going up
    })
  })

  describe('input validation', () => {
    it('rejects a zero step with a RangeError', () => {
      expect(() => [...range(0, 5, 0)]).toThrow(RangeError)
    })
    it('validates step on the first pull (before yielding any value)', () => {
      // A generator body runs on first next(); the guard must fire there, not
      // after some values have already escaped.
      const gen = range(0, 5, 0)
      expect(() => gen.next()).toThrow(RangeError)
    })
  })

  describe('purity & determinism', () => {
    it('produces the same sequence on every fresh call', () => {
      expectDeterministic((s, e) => [...range(s, e)], 0, 5)
    })
  })

  describe('laziness (performance)', () => {
    it('does not materialize range(0, 1e9) to pull a few values', () => {
      // A solution that builds an array first would hang/OOM here.
      const gen = range(0, 1e9)
      expect(gen.next().value).toBe(0)
      expect(gen.next().value).toBe(1)
      expect(gen.next().value).toBe(2)
    })
  })
})

describe('zip', () => {
  describe('correctness', () => {
    it('pairs elements positionally', () => {
      expect([...zip([1, 2, 3], ['a', 'b', 'c'])]).toEqual([
        [1, 'a'],
        [2, 'b'],
        [3, 'c'],
      ])
    })
    it('supports three or more iterables', () => {
      expect([...zip([1, 2], ['a', 'b'], [true, false])]).toEqual([
        [1, 'a', true],
        [2, 'b', false],
      ])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('stops at the shortest input', () => {
      expect([...zip([1, 2, 3], ['a', 'b'])]).toEqual([
        [1, 'a'],
        [2, 'b'],
      ])
      expect([...zip([1], ['a', 'b', 'c'])]).toEqual([[1, 'a']])
    })
    it('yields nothing when any input is empty', () => {
      expect([...zip([], [1, 2])]).toEqual([])
      expect([...zip([1, 2], [])]).toEqual([])
    })
    it('a single iterable yields 1-tuples', () => {
      expect([...zip([1, 2])]).toEqual([[1], [2]])
    })
    it('no iterables yields nothing', () => {
      expect([...zip()]).toEqual([])
    })
    it('consumes any iterable — strings and Sets', () => {
      expect([...zip('ab', new Set([1, 2]))]).toEqual([
        ['a', 1],
        ['b', 2],
      ])
    })
  })

  describe('laziness & anti-pattern traps', () => {
    it('advances each source in lockstep from one-shot generators (no re-iteration/indexing)', () => {
      // Grabbing Symbol.iterator once per source and stepping it is the only
      // way this passes — indexing or re-iterating breaks on one-shot sources.
      const a = oneShot(1, 2, 3)
      const b = oneShot('x', 'y')
      expect([...zip(a, b)]).toEqual([
        [1, 'x'],
        [2, 'y'],
      ])
    })
    it('does not pre-measure lengths — pairs a lazy infinite source against a short one', () => {
      function* naturals() {
        for (let n = 0; ; n++) yield n
      }
      expect([...zip(naturals(), ['a', 'b', 'c'])]).toEqual([
        [0, 'a'],
        [1, 'b'],
        [2, 'c'],
      ])
    })
  })

  describe('purity', () => {
    it('does not mutate frozen inputs', () => {
      const a = deepFreeze([1, 2, 3])
      const b = deepFreeze(['a', 'b', 'c'])
      expect([...zip(a, b)]).toEqual([
        [1, 'a'],
        [2, 'b'],
        [3, 'c'],
      ])
    })
  })
})

describe('enumerate', () => {
  describe('correctness', () => {
    it('yields [index, value] pairs from 0', () => {
      expect([...enumerate(['a', 'b', 'c'])]).toEqual([
        [0, 'a'],
        [1, 'b'],
        [2, 'c'],
      ])
    })
    it('honors a custom start index', () => {
      expect([...enumerate(['a', 'b'], 1)]).toEqual([
        [1, 'a'],
        [2, 'b'],
      ])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('supports a negative start index', () => {
      expect([...enumerate(['a', 'b'], -2)]).toEqual([
        [-2, 'a'],
        [-1, 'b'],
      ])
    })
    it('an empty iterable yields nothing', () => {
      expect([...enumerate([])]).toEqual([])
    })
    it('iterates strings by code point (unicode-safe, not by UTF-16 index)', () => {
      // 😀 is a single code point; index-based iteration would split the surrogate pair.
      expect([...enumerate('a😀b')]).toEqual([
        [0, 'a'],
        [1, '😀'],
        [2, 'b'],
      ])
    })
    it('consumes Sets and generators via the iteration protocol', () => {
      expect([...enumerate(new Set(['x', 'y']))]).toEqual([
        [0, 'x'],
        [1, 'y'],
      ])
      expect([...enumerate(oneShot('p', 'q'))]).toEqual([
        [0, 'p'],
        [1, 'q'],
      ])
    })
  })
})

describe('chunk', () => {
  describe('correctness', () => {
    it('splits into fixed-size arrays', () => {
      expect([...chunk([1, 2, 3, 4], 2)]).toEqual([
        [1, 2],
        [3, 4],
      ])
      expect([...chunk([1, 2, 3, 4, 5, 6], 3)]).toEqual([
        [1, 2, 3],
        [4, 5, 6],
      ])
    })
    it('size 1 yields singletons', () => {
      expect([...chunk([1, 2, 3], 1)]).toEqual([[1], [2], [3]])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('emits a short final chunk for a non-multiple length', () => {
      expect([...chunk([1, 2, 3, 4, 5], 2)]).toEqual([[1, 2], [3, 4], [5]])
    })
    it('a size larger than the input yields a single short chunk', () => {
      expect([...chunk([1], 3)]).toEqual([[1]])
      expect([...chunk([1, 2], 10)]).toEqual([[1, 2]])
    })
    it('an empty iterable yields nothing', () => {
      expect([...chunk([], 2)]).toEqual([])
    })
    it('iterates strings by code point (unicode-safe)', () => {
      expect([...chunk('a😀b', 2)]).toEqual([['a', '😀'], ['b']])
    })
  })

  describe('input validation', () => {
    it('rejects a non-positive or non-integer size with a RangeError', () => {
      expect(() => [...chunk([1, 2], 0)]).toThrow(RangeError)
      expect(() => [...chunk([1, 2], -1)]).toThrow(RangeError)
      expect(() => [...chunk([1, 2], 1.5)]).toThrow(RangeError)
      expect(() => [...chunk([1, 2], Number.NaN)]).toThrow(RangeError)
    })
    it('validates size on the first pull (before yielding any chunk)', () => {
      const gen = chunk([1, 2], 0)
      expect(() => gen.next()).toThrow(RangeError)
    })
  })

  describe('laziness & anti-pattern traps', () => {
    it('consumes a one-shot generator (iteration protocol, not indexing)', () => {
      expect([...chunk(oneShot(1, 2, 3), 2)]).toEqual([[1, 2], [3]])
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([1, 2, 3, 4, 5])
      expect([...chunk(input, 2)]).toEqual([[1, 2], [3, 4], [5]])
    })
  })
})
