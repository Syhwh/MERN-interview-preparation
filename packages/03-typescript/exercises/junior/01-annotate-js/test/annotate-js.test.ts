import { describe as group, expect, it } from 'vitest'
import { add, firstOrNull, formatUser } from '#ex/junior/01-annotate-js'

group('add', () => {
  it('adds two positive numbers', () => {
    expect(add(2, 3)).toBe(5)
  })

  it('handles zero and negatives', () => {
    expect(add(0, 0)).toBe(0)
    expect(add(-4, 1)).toBe(-3)
    expect(add(-4, -6)).toBe(-10)
  })
})

group('formatUser', () => {
  it('formats a user as "name (age)"', () => {
    expect(formatUser({ name: 'Ada', age: 36 })).toBe('Ada (36)')
    expect(formatUser({ name: 'Grace', age: 45 })).toBe('Grace (45)')
  })

  it('reads name and age off the passed record', () => {
    expect(formatUser({ name: 'Bo', age: 0 })).toBe('Bo (0)')
  })
})

group('firstOrNull', () => {
  it('returns the first element of a non-empty array', () => {
    expect(firstOrNull([10, 20, 30])).toBe(10)
    expect(firstOrNull([7])).toBe(7)
  })

  it('returns null for an empty array', () => {
    expect(firstOrNull([])).toBeNull()
  })

  it('returns a falsy-but-present first element rather than null', () => {
    expect(firstOrNull([0, 1])).toBe(0)
  })
})
