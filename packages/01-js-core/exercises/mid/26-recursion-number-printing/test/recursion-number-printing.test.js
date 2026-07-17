import { describe, expect, it } from 'vitest'
import { numberToWords, pyramid, range } from '../src/index.js'

describe('recursion-number-printing — normal cases', () => {
  it('range builds ascending sequences', () => {
    expect(range(1, 5)).toEqual([1, 2, 3, 4, 5])
    expect(range(0, 3)).toEqual([0, 1, 2, 3])
    expect(range(-2, 2)).toEqual([-2, -1, 0, 1, 2])
  })

  it('range builds descending sequences', () => {
    expect(range(5, 1)).toEqual([5, 4, 3, 2, 1])
    expect(range(2, -2)).toEqual([2, 1, 0, -1, -2])
  })

  it('numberToWords spells small numbers, teens, and tens', () => {
    expect(numberToWords(1)).toBe('one')
    expect(numberToWords(13)).toBe('thirteen')
    expect(numberToWords(20)).toBe('twenty')
    expect(numberToWords(42)).toBe('forty-two')
    expect(numberToWords(99)).toBe('ninety-nine')
  })

  it('numberToWords spells hundreds and thousand-groups without "and"', () => {
    expect(numberToWords(100)).toBe('one hundred')
    expect(numberToWords(101)).toBe('one hundred one')
    expect(numberToWords(1234)).toBe('one thousand two hundred thirty-four')
    expect(numberToWords(1000000)).toBe('one million')
    expect(numberToWords(1234567)).toBe(
      'one million two hundred thirty-four thousand five hundred sixty-seven',
    )
  })

  it('numberToWords reaches into the billions', () => {
    expect(numberToWords(1000000000)).toBe('one billion')
    expect(numberToWords(2000000005)).toBe('two billion five')
  })

  it('pyramid builds left-aligned digit rows', () => {
    expect(pyramid(3)).toEqual(['1', '12', '123'])
    expect(pyramid(4)).toEqual(['1', '12', '123', '1234'])
    expect(pyramid(5)).toEqual(['1', '12', '123', '1234', '12345'])
  })
})

describe('recursion-number-printing — edge cases', () => {
  it('range(n, n) is a single element', () => {
    expect(range(3, 3)).toEqual([3])
    expect(range(0, 0)).toEqual([0])
  })

  it('numberToWords(0) is "zero"', () => {
    expect(numberToWords(0)).toBe('zero')
  })

  it('numberToWords handles negatives', () => {
    expect(numberToWords(-45)).toBe('negative forty-five')
    expect(numberToWords(-1000)).toBe('negative one thousand')
  })

  it('numberToWords covers the teen/ten boundaries', () => {
    expect(numberToWords(11)).toBe('eleven')
    expect(numberToWords(19)).toBe('nineteen')
    expect(numberToWords(21)).toBe('twenty-one')
    expect(numberToWords(90)).toBe('ninety')
  })

  it('numberToWords rejects non-integers with RangeError', () => {
    expect(() => numberToWords(2.5)).toThrow(RangeError)
    expect(() => numberToWords(Number.NaN)).toThrow(RangeError)
  })

  it('pyramid(1) is ["1"] and pyramid(0) is empty', () => {
    expect(pyramid(1)).toEqual(['1'])
    expect(pyramid(0)).toEqual([])
  })
})
