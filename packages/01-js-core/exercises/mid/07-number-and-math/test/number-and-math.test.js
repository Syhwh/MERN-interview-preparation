import { describe, expect, it } from 'vitest'
import { average, clamp, inRange, range, roundTo } from '../src/index.js'

describe('number-and-math — normal cases', () => {
  it('clamp pins values into range', () => {
    expect(clamp(12, 0, 10)).toBe(10)
    expect(clamp(-1, 0, 10)).toBe(0)
    expect(clamp(5, 0, 10)).toBe(5)
  })

  it('roundTo rounds to decimal places', () => {
    expect(roundTo(3.14159, 2)).toBe(3.14)
    expect(roundTo(3.14159, 0)).toBe(3)
    expect(roundTo(2.5, 0)).toBe(3)
    expect(roundTo(1234.5678, 1)).toBe(1234.6)
  })

  it('inRange is true inside the half-open interval', () => {
    expect(inRange(5, 0, 10)).toBe(true)
    expect(inRange(0, 0, 10)).toBe(true)
  })

  it('average computes the arithmetic mean', () => {
    expect(average([2, 4, 6])).toBe(4)
    expect(average([10])).toBe(10)
  })

  it('range counts up, exclusive of end', () => {
    expect(range(0, 5)).toEqual([0, 1, 2, 3, 4])
    expect(range(2, 5)).toEqual([2, 3, 4])
  })
})

describe('number-and-math — edge cases', () => {
  it('clamp handles negative bounds', () => {
    expect(clamp(-5, -3, 3)).toBe(-3)
    expect(clamp(0, -3, 3)).toBe(0)
    expect(clamp(9, -3, 3)).toBe(3)
  })

  it('roundTo(1.005, 2) returns 1 due to IEEE-754', () => {
    expect(roundTo(1.005, 2)).toBe(1)
  })

  it('inRange excludes the upper bound (half-open)', () => {
    expect(inRange(10, 0, 10)).toBe(false)
    expect(inRange(-1, 0, 10)).toBe(false)
  })

  it('average of an empty array is NaN', () => {
    expect(average([])).toBeNaN()
  })

  it('range descends when start > end', () => {
    expect(range(5, 0)).toEqual([5, 4, 3, 2, 1])
    expect(range(3, 0, 1)).toEqual([3, 2, 1])
  })

  it('range with a step that does not divide evenly stops before end', () => {
    expect(range(0, 10, 3)).toEqual([0, 3, 6, 9])
    expect(range(10, 0, 3)).toEqual([10, 7, 4, 1])
  })

  it('range with start === end is empty', () => {
    expect(range(4, 4)).toEqual([])
  })
})
