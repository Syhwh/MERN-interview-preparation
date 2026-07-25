import { describe as group, expect, it } from 'vitest'
import { asConst, describe, pluralize } from '#ex/junior/02-primitives-and-inference'

group('asConst', () => {
  it('returns the value unchanged', () => {
    expect(asConst('dark')).toBe('dark')
    expect(asConst(42)).toBe(42)
    expect(asConst(true)).toBe(true)
  })
})

group('describe', () => {
  it('describes each primitive by its type', () => {
    expect(describe('hi')).toBe('string: hi')
    expect(describe(42)).toBe('number: 42')
    expect(describe(true)).toBe('boolean: true')
    expect(describe(false)).toBe('boolean: false')
  })

  it('handles the empty string and zero', () => {
    expect(describe('')).toBe('string: ')
    expect(describe(0)).toBe('number: 0')
  })
})

group('pluralize', () => {
  it('keeps the word singular only for a count of 1', () => {
    expect(pluralize('cat', 1)).toBe('1 cat')
  })

  it('pluralises for any other count, including 0', () => {
    expect(pluralize('cat', 2)).toBe('2 cats')
    expect(pluralize('cat', 0)).toBe('0 cats')
    expect(pluralize('box', 3)).toBe('3 boxs')
  })
})
