import { describe, expect, it } from 'vitest'
import { expectDeterministic } from '#test-helpers'
import { numberToWords, pyramid, range } from '../src/index.js'

describe('range', () => {
  describe('correctness', () => {
    it('builds ascending sequences', () => {
      expect(range(1, 5)).toEqual([1, 2, 3, 4, 5])
      expect(range(0, 3)).toEqual([0, 1, 2, 3])
    })
    it('builds descending sequences (not just ascending)', () => {
      expect(range(5, 1)).toEqual([5, 4, 3, 2, 1])
      expect(range(3, 0)).toEqual([3, 2, 1, 0])
    })
    it('spans across zero in both directions', () => {
      expect(range(-2, 2)).toEqual([-2, -1, 0, 1, 2])
      expect(range(2, -2)).toEqual([2, 1, 0, -1, -2])
    })
    it('range(n, n) is a single element', () => {
      expect(range(3, 3)).toEqual([3])
      expect(range(0, 0)).toEqual([0])
      expect(range(-7, -7)).toEqual([-7])
    })
    it('produces the exact length for a wide span', () => {
      const asc = range(1, 500)
      expect(asc).toHaveLength(500)
      expect(asc[0]).toBe(1)
      expect(asc[499]).toBe(500)
      const desc = range(500, 1)
      expect(desc).toHaveLength(500)
      expect(desc[0]).toBe(500)
      expect(desc[499]).toBe(1)
    })
  })

  describe('input validation', () => {
    // A fractional bound never lands on the `from === to` base case, so a naive recurse
    // would overshoot forever and blow the stack. The guard must be an explicit, fast
    // RangeError — matched by message so a Maximum-call-stack overflow can't pass by luck.
    it('throws RangeError on a non-integer bound', () => {
      expect(() => range(1, 4.5)).toThrow(/integer/)
      expect(() => range(1, 4.5)).toThrow(RangeError)
      expect(() => range(0.5, 4)).toThrow(/integer/)
    })
    it('throws RangeError on NaN or Infinity bounds', () => {
      expect(() => range(Number.NaN, 3)).toThrow(RangeError)
      expect(() => range(0, Number.POSITIVE_INFINITY)).toThrow(RangeError)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(range, 1, 6)
      expectDeterministic(range, 6, -3)
    })
  })
})

describe('numberToWords', () => {
  describe('correctness', () => {
    it('spells ones, teens, and tens', () => {
      expect(numberToWords(1)).toBe('one')
      expect(numberToWords(9)).toBe('nine')
      expect(numberToWords(13)).toBe('thirteen')
      expect(numberToWords(20)).toBe('twenty')
      expect(numberToWords(90)).toBe('ninety')
    })
    it('hyphenates 21–99 and only there', () => {
      expect(numberToWords(21)).toBe('twenty-one')
      expect(numberToWords(42)).toBe('forty-two')
      expect(numberToWords(99)).toBe('ninety-nine')
      expect(numberToWords(30)).toBe('thirty') // exact ten: no hyphen
    })
    it('covers the teen/ten boundaries', () => {
      expect(numberToWords(11)).toBe('eleven')
      expect(numberToWords(12)).toBe('twelve')
      expect(numberToWords(19)).toBe('nineteen')
      expect(numberToWords(100)).toBe('one hundred')
      expect(numberToWords(1000)).toBe('one thousand')
    })
    it('spells hundreds and thousand-groups', () => {
      expect(numberToWords(1234)).toBe('one thousand two hundred thirty-four')
      expect(numberToWords(1234567)).toBe(
        'one million two hundred thirty-four thousand five hundred sixty-seven',
      )
    })
    it('reaches every scale up to a quadrillion', () => {
      expect(numberToWords(1000000)).toBe('one million')
      expect(numberToWords(1000000000)).toBe('one billion')
      expect(numberToWords(1000000000000)).toBe('one trillion')
      expect(numberToWords(1000000000000000)).toBe('one quadrillion')
      expect(numberToWords(1234567890123)).toBe(
        'one trillion two hundred thirty-four billion five hundred sixty-seven ' +
          'million eight hundred ninety thousand one hundred twenty-three',
      )
    })
  })

  describe('defined behavior for tricky values', () => {
    it('numberToWords(0) is exactly "zero"', () => {
      expect(numberToWords(0)).toBe('zero')
    })
    it('handles negatives, including hundreds and thousands', () => {
      expect(numberToWords(-45)).toBe('negative forty-five')
      expect(numberToWords(-101)).toBe('negative one hundred one')
      expect(numberToWords(-1000)).toBe('negative one thousand')
    })
  })

  describe('input validation', () => {
    it('throws RangeError on a non-integer', () => {
      expect(() => numberToWords(2.5)).toThrow(RangeError)
      expect(() => numberToWords(0.1)).toThrow(RangeError)
    })
    it('throws RangeError on NaN and ±Infinity', () => {
      expect(() => numberToWords(Number.NaN)).toThrow(RangeError)
      expect(() => numberToWords(Number.POSITIVE_INFINITY)).toThrow(RangeError)
      expect(() => numberToWords(Number.NEGATIVE_INFINITY)).toThrow(RangeError)
    })
  })

  describe('anti-pattern traps', () => {
    // "Works for the sample" solutions leak the British "and", double-count dropped
    // interior groups, or forget that an empty middle group contributes nothing.
    it('never inserts "and"', () => {
      expect(numberToWords(101)).toBe('one hundred one')
      expect(numberToWords(111)).toBe('one hundred eleven')
      expect(numberToWords(100).includes('and')).toBe(false)
    })
    it('drops empty interior thousand-groups instead of naming them', () => {
      // Not "one thousand thousand", and the zero million/thousand groups vanish.
      expect(numberToWords(1000000)).toBe('one million')
      expect(numberToWords(2000000005)).toBe('two billion five')
      expect(numberToWords(1000000007)).toBe('one billion seven')
    })
    it('joins with single spaces, no leading/trailing whitespace', () => {
      const words = numberToWords(1234567)
      expect(words).toBe(words.trim())
      expect(words).not.toMatch(/\s{2,}/)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(numberToWords, 1234567)
      expectDeterministic(numberToWords, -1000)
    })
  })
})

describe('pyramid', () => {
  describe('correctness', () => {
    it('builds every row, each 1..i concatenated (not just the last)', () => {
      expect(pyramid(3)).toEqual(['1', '12', '123'])
      expect(pyramid(4)).toEqual(['1', '12', '123', '1234'])
      expect(pyramid(5)).toEqual(['1', '12', '123', '1234', '12345'])
    })
    it('pyramid(1) is ["1"]', () => {
      expect(pyramid(1)).toEqual(['1'])
    })
    it('builds a taller pyramid, rows are 1..i concatenated (multi-digit past 9)', () => {
      const rows = pyramid(12)
      expect(rows).toHaveLength(12)
      expect(rows[0]).toBe('1')
      expect(rows[8]).toBe('123456789') // row 9 = 1..9
      expect(rows[9]).toBe('12345678910') // row 10 concatenates the number 10, not a digit
      expect(rows[11]).toBe('123456789101112') // row 12
    })
  })

  describe('defined behavior for tricky values', () => {
    it('pyramid(0) and any n <= 0 is []', () => {
      expect(pyramid(0)).toEqual([])
      expect(pyramid(-3)).toEqual([])
    })
  })

  describe('input validation', () => {
    it('throws RangeError on a non-integer row count', () => {
      expect(() => pyramid(2.5)).toThrow(/integer/)
      expect(() => pyramid(2.5)).toThrow(RangeError)
      expect(() => pyramid(Number.NaN)).toThrow(RangeError)
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(pyramid, 6)
    })
  })
})
