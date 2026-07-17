import { describe, expect, it } from 'vitest'
import {
  addDays,
  diffInDays,
  formatISODate,
  isWeekendUTC,
  startOfDayUTC,
} from '../src/index.js'

const utc = (y, m, d, h = 0, min = 0) => new Date(Date.UTC(y, m, d, h, min))

describe('date-utils — normal cases', () => {
  it('addDays advances by whole days', () => {
    expect(formatISODate(addDays(utc(2024, 0, 1), 5))).toBe('2024-01-06')
  })

  it('diffInDays counts whole days between dates', () => {
    expect(diffInDays(utc(2024, 0, 10), utc(2024, 0, 1))).toBe(9)
  })

  it('startOfDayUTC zeroes the time of day', () => {
    const start = startOfDayUTC(utc(2024, 5, 15, 13, 45))
    expect(start.getUTCHours()).toBe(0)
    expect(start.getUTCMinutes()).toBe(0)
    expect(formatISODate(start)).toBe('2024-06-15')
  })

  it('formatISODate zero-pads month and day', () => {
    expect(formatISODate(utc(2024, 0, 5))).toBe('2024-01-05')
    expect(formatISODate(utc(2024, 8, 9))).toBe('2024-09-09')
  })

  it('isWeekendUTC detects Saturday and Sunday', () => {
    expect(isWeekendUTC(utc(2024, 0, 6))).toBe(true) // Saturday
    expect(isWeekendUTC(utc(2024, 0, 7))).toBe(true) // Sunday
    expect(isWeekendUTC(utc(2024, 0, 8))).toBe(false) // Monday
  })
})

describe('date-utils — edge cases', () => {
  it('addDays crosses a year boundary', () => {
    expect(formatISODate(addDays(utc(2024, 11, 31), 1))).toBe('2025-01-01')
  })

  it('addDays crosses a month boundary', () => {
    expect(formatISODate(addDays(utc(2024, 0, 31), 1))).toBe('2024-02-01')
  })

  it('addDays accepts a negative n', () => {
    expect(formatISODate(addDays(utc(2024, 0, 1), -1))).toBe('2023-12-31')
  })

  it('diffInDays can be negative when a precedes b', () => {
    expect(diffInDays(utc(2024, 0, 1), utc(2024, 0, 10))).toBe(-9)
  })

  it('diffInDays ignores time of day (whole calendar days)', () => {
    expect(diffInDays(utc(2024, 0, 2, 1), utc(2024, 0, 1, 23))).toBe(1)
  })

  it('does not mutate the input Date', () => {
    const input = utc(2024, 0, 1)
    const before = input.getTime()
    addDays(input, 10)
    startOfDayUTC(input)
    formatISODate(input)
    isWeekendUTC(input)
    expect(input.getTime()).toBe(before)
  })
})
