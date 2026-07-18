import { describe, expect, it } from 'vitest'
import { expectDeterministic } from '#test-helpers'
import {
  addDays,
  diffInDays,
  formatISODate,
  isWeekendUTC,
  startOfDayUTC,
} from '../src/index.js'

const utc = (y, m, d, h = 0, min = 0, s = 0, ms = 0) =>
  new Date(Date.UTC(y, m, d, h, min, s, ms))

describe('addDays', () => {
  describe('correctness', () => {
    it('advances by whole days', () => {
      expect(formatISODate(addDays(utc(2024, 0, 1), 5))).toBe('2024-01-06')
    })
    it('returns a distinct Date, offset by exactly n*24h', () => {
      const input = utc(2024, 0, 1)
      const out = addDays(input, 3)
      expect(out).not.toBe(input)
      expect(out.getTime() - input.getTime()).toBe(3 * 86_400_000)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('crosses a year boundary', () => {
      expect(formatISODate(addDays(utc(2024, 11, 31), 1))).toBe('2025-01-01')
    })
    it('crosses a month boundary', () => {
      expect(formatISODate(addDays(utc(2024, 0, 31), 1))).toBe('2024-02-01')
    })
    it('crosses a leap day (2024-02-28 + 1 → 02-29)', () => {
      expect(formatISODate(addDays(utc(2024, 1, 28), 1))).toBe('2024-02-29')
    })
    it('accepts a negative n', () => {
      expect(formatISODate(addDays(utc(2024, 0, 1), -1))).toBe('2023-12-31')
    })
    it('n === 0 returns the same instant in a new object', () => {
      const input = utc(2024, 5, 15, 9, 30)
      const out = addDays(input, 0)
      expect(out).not.toBe(input)
      expect(out.getTime()).toBe(input.getTime())
    })
  })

  describe('purity', () => {
    it('does not mutate the input Date', () => {
      const input = utc(2024, 0, 1)
      const before = input.getTime()
      addDays(input, 10)
      expect(input.getTime()).toBe(before)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(addDays, utc(2024, 0, 1), 5)
    })
  })
})

describe('diffInDays', () => {
  describe('correctness', () => {
    it('counts whole days between dates (a - b)', () => {
      expect(diffInDays(utc(2024, 0, 10), utc(2024, 0, 1))).toBe(9)
    })
    it('is 0 for the same UTC day', () => {
      expect(diffInDays(utc(2024, 0, 1, 8), utc(2024, 0, 1, 20))).toBe(0)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('is negative when a precedes b', () => {
      expect(diffInDays(utc(2024, 0, 1), utc(2024, 0, 10))).toBe(-9)
    })
    it('ignores time of day (compares UTC midnights)', () => {
      expect(diffInDays(utc(2024, 0, 2, 1), utc(2024, 0, 1, 23))).toBe(1)
    })
    it('counts across a year boundary', () => {
      expect(diffInDays(utc(2025, 0, 1), utc(2024, 11, 31))).toBe(1)
    })
    it('includes the leap day when spanning it', () => {
      expect(diffInDays(utc(2024, 2, 1), utc(2024, 1, 1))).toBe(29)
    })
  })

  describe('purity', () => {
    it('does not mutate either input', () => {
      const a = utc(2024, 0, 10, 5)
      const b = utc(2024, 0, 1, 5)
      const ba = a.getTime()
      const bb = b.getTime()
      diffInDays(a, b)
      expect(a.getTime()).toBe(ba)
      expect(b.getTime()).toBe(bb)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(diffInDays, utc(2024, 0, 10), utc(2024, 0, 1))
    })
  })
})

describe('startOfDayUTC', () => {
  describe('correctness', () => {
    it('zeroes hours, minutes, seconds and milliseconds', () => {
      const start = startOfDayUTC(utc(2024, 5, 15, 13, 45, 30, 500))
      expect(start.getUTCHours()).toBe(0)
      expect(start.getUTCMinutes()).toBe(0)
      expect(start.getUTCSeconds()).toBe(0)
      expect(start.getUTCMilliseconds()).toBe(0)
      expect(formatISODate(start)).toBe('2024-06-15')
    })
    it('is already-midnight-safe (idempotent on a start-of-day input)', () => {
      const midnight = utc(2024, 5, 15)
      expect(startOfDayUTC(midnight).getTime()).toBe(midnight.getTime())
    })
  })

  describe('purity', () => {
    it('returns a new Date and does not mutate the input', () => {
      const input = utc(2024, 5, 15, 13, 45)
      const before = input.getTime()
      const out = startOfDayUTC(input)
      expect(out).not.toBe(input)
      expect(input.getTime()).toBe(before)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(startOfDayUTC, utc(2024, 5, 15, 13, 45))
    })
  })
})

describe('formatISODate', () => {
  describe('correctness', () => {
    it('formats as YYYY-MM-DD', () => {
      expect(formatISODate(utc(2024, 0, 1))).toBe('2024-01-01')
    })
    it('zero-pads month and day', () => {
      expect(formatISODate(utc(2024, 0, 5))).toBe('2024-01-05')
      expect(formatISODate(utc(2024, 8, 9))).toBe('2024-09-09')
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('remembers getUTCMonth() is 0-based (December → 12)', () => {
      expect(formatISODate(utc(2024, 11, 25))).toBe('2024-12-25')
    })
    it('zero-pads a year below 1000 to four digits', () => {
      expect(formatISODate(utc(476, 0, 1))).toBe('0476-01-01')
    })
    it('reflects the UTC calendar day regardless of time of day', () => {
      expect(formatISODate(utc(2024, 5, 15, 23, 59, 59, 999))).toBe('2024-06-15')
    })
  })

  describe('quality', () => {
    it('is deterministic across repeated calls', () => {
      expectDeterministic(formatISODate, utc(2024, 8, 9))
    })
  })
})

describe('isWeekendUTC', () => {
  describe('correctness', () => {
    it('is true for Saturday and Sunday', () => {
      expect(isWeekendUTC(utc(2024, 0, 6))).toBe(true) // Saturday
      expect(isWeekendUTC(utc(2024, 0, 7))).toBe(true) // Sunday
    })
    it('is false for every weekday', () => {
      // 2024-01-08 Mon … 2024-01-12 Fri
      for (let day = 8; day <= 12; day++) {
        expect(isWeekendUTC(utc(2024, 0, day))).toBe(false)
      }
    })
  })

  describe('quality', () => {
    it('returns a real boolean', () => {
      expect(typeof isWeekendUTC(utc(2024, 0, 6))).toBe('boolean')
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(isWeekendUTC, utc(2024, 0, 6))
    })
  })
})
