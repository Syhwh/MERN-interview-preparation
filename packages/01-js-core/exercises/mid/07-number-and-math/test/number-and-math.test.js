import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { average, clamp, inRange, range, roundTo } from '../src/index.js'

describe('clamp', () => {
  describe('correctness', () => {
    it('pins values above, below, and inside the range', () => {
      expect(clamp(12, 0, 10)).toBe(10)
      expect(clamp(-1, 0, 10)).toBe(0)
      expect(clamp(5, 0, 10)).toBe(5)
    })
    it('returns the bounds exactly when n is at a boundary (inclusive)', () => {
      expect(clamp(0, 0, 10)).toBe(0)
      expect(clamp(10, 0, 10)).toBe(10)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('handles negative bounds and values', () => {
      expect(clamp(-5, -3, 3)).toBe(-3)
      expect(clamp(0, -3, 3)).toBe(0)
      expect(clamp(9, -3, 3)).toBe(3)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(clamp, 12, 0, 10)
    })
  })
})

describe('roundTo', () => {
  describe('correctness', () => {
    it('rounds to the requested number of decimals', () => {
      expect(roundTo(3.14159, 2)).toBe(3.14)
      expect(roundTo(3.14159, 0)).toBe(3)
      expect(roundTo(1234.5678, 1)).toBe(1234.6)
    })
    it('rounds halves up toward +Infinity (Math.round)', () => {
      expect(roundTo(2.5, 0)).toBe(3)
      expect(roundTo(0.5, 0)).toBe(1)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('roundTo(1.005, 2) === 1, not 1.01 (IEEE-754 stores 1.00499…)', () => {
      expect(roundTo(1.005, 2)).toBe(1)
    })
    it('rounds a negative half toward +Infinity, not away from zero', () => {
      // Math.round(-2.5) === -2, so roundTo(-2.5, 0) === -2 (not -3).
      expect(roundTo(-2.5, 0)).toBe(-2)
      expect(roundTo(-2.4, 0)).toBe(-2)
    })
    it('negative decimals round to tens/hundreds', () => {
      expect(roundTo(12345, -2)).toBe(12300)
      expect(roundTo(12345, -1)).toBe(12350)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(roundTo, 3.14159, 2)
    })
  })
})

describe('inRange', () => {
  describe('correctness', () => {
    it('is true for values inside the half-open interval', () => {
      expect(inRange(5, 0, 10)).toBe(true)
      expect(inRange(1, 0, 10)).toBe(true)
    })
  })

  describe('defined behavior for tricky inputs (half-open)', () => {
    it('includes the lower bound', () => {
      expect(inRange(0, 0, 10)).toBe(true)
    })
    it('excludes the upper bound', () => {
      expect(inRange(10, 0, 10)).toBe(false)
    })
    it('is false below the lower bound', () => {
      expect(inRange(-1, 0, 10)).toBe(false)
    })
    it('an empty interval (start === end) contains nothing', () => {
      expect(inRange(5, 5, 5)).toBe(false)
    })
    it('a reversed interval (start > end) contains nothing', () => {
      expect(inRange(5, 10, 0)).toBe(false)
      expect(inRange(10, 10, 0)).toBe(false)
    })
  })

  describe('quality', () => {
    it('returns a real boolean', () => {
      expect(typeof inRange(5, 0, 10)).toBe('boolean')
    })
  })
})

describe('average', () => {
  describe('correctness', () => {
    it('computes the arithmetic mean', () => {
      expect(average([2, 4, 6])).toBe(4)
      expect(average([10])).toBe(10)
      expect(average([1, 2, 3, 4])).toBe(2.5)
    })
    it('handles negatives and decimals', () => {
      expect(average([-2, -4, -6])).toBe(-4)
      expect(average([1.5, 2.5])).toBe(2)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('an empty array averages to NaN (undefined mean, not 0)', () => {
      expect(average([])).toBeNaN()
    })
    it('a NaN element makes the whole mean NaN', () => {
      expect(average([1, Number.NaN, 2])).toBeNaN()
    })
    it('an Infinity element makes the mean Infinity', () => {
      expect(average([2, Number.POSITIVE_INFINITY, 4])).toBe(
        Number.POSITIVE_INFINITY,
      )
    })
  })

  describe('purity', () => {
    it('does not mutate a frozen input', () => {
      const input = deepFreeze([2, 4, 6])
      expect(average(input)).toBe(4)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(average, [2, 4, 6, 8])
    })
  })
})

describe('range', () => {
  describe('correctness', () => {
    it('counts up, exclusive of end', () => {
      expect(range(0, 5)).toEqual([0, 1, 2, 3, 4])
      expect(range(2, 5)).toEqual([2, 3, 4])
    })
    it('counts down when start > end', () => {
      expect(range(5, 0)).toEqual([5, 4, 3, 2, 1])
      expect(range(3, 0, 1)).toEqual([3, 2, 1])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('start === end yields an empty array', () => {
      expect(range(4, 4)).toEqual([])
    })
    it('a step that does not divide the span evenly stops before end', () => {
      expect(range(0, 10, 3)).toEqual([0, 3, 6, 9])
      expect(range(10, 0, 3)).toEqual([10, 7, 4, 1])
    })
    it('uses the step magnitude, so a negative step is treated as positive', () => {
      expect(range(0, 6, -2)).toEqual([0, 2, 4])
      expect(range(6, 0, -2)).toEqual([6, 4, 2])
    })
    it('supports a fractional step', () => {
      expect(range(0, 1, 0.25)).toEqual([0, 0.25, 0.5, 0.75])
    })
    it('uses ordinary IEEE-754 arithmetic for non-binary fractional steps', () => {
      expect(range(0, 0.5, 0.1)).toEqual([
        0,
        0.1,
        0.2,
        0.30000000000000004,
        0.4,
      ])
    })
  })

  describe('input validation', () => {
    it('throws RangeError on a zero step (cannot advance)', () => {
      expect(() => range(0, 5, 0)).toThrow(RangeError)
      expect(() => range(4, 4, 0)).toThrow(RangeError)
    })
  })

  describe('purity & quality', () => {
    it('returns a fresh array on each call (no shared state)', () => {
      expect(range(0, 3)).not.toBe(range(0, 3))
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(range, 0, 10, 3)
    })
  })
})
