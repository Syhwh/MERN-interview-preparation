import { describe, expect, it } from 'vitest'
import { parseInput } from '#ex/mid/04-function-types'

describe('function types — normal cases', () => {
  it('parseInput parses a date string', () => {
    const d = parseInput('2020-06-15T00:00:00.000Z')
    expect(d).toBeInstanceOf(Date)
    expect(d.toISOString()).toBe('2020-06-15T00:00:00.000Z')
  })

  it('parseInput treats a number as epoch milliseconds', () => {
    const d = parseInput(0)
    expect(d).toBeInstanceOf(Date)
    expect(d.getTime()).toBe(0)
  })

  it('parseInput round-trips a millisecond timestamp', () => {
    const ms = Date.UTC(2021, 0, 1)
    expect(parseInput(ms).getTime()).toBe(ms)
  })
})

describe('function types — edge cases', () => {
  it('parseInput throws on an unparseable string', () => {
    expect(() => parseInput('not-a-date')).toThrow(/parse/i)
  })

  it('parseInput throws on NaN', () => {
    expect(() => parseInput(Number.NaN)).toThrow(/parse/i)
  })
})
