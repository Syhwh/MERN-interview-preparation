import { describe as group, expect, it } from 'vitest'
import { assertNever, describe, isDefined, isNumber, isString } from '#ex/mid/02-type-narrowing'

group('type narrowing — normal cases', () => {
  it('isString is true only for strings', () => {
    expect(isString('hi')).toBe(true)
    expect(isString(42)).toBe(false)
    expect(isString(null)).toBe(false)
  })

  it('isNumber is true only for numbers', () => {
    expect(isNumber(42)).toBe(true)
    expect(isNumber('42')).toBe(false)
  })

  it('isDefined rejects null and undefined, accepts everything else', () => {
    expect(isDefined(0)).toBe(true)
    expect(isDefined('')).toBe(true)
    expect(isDefined(false)).toBe(true)
    expect(isDefined(null)).toBe(false)
    expect(isDefined(undefined)).toBe(false)
  })

  it('describe narrows each union member', () => {
    expect(describe('hello')).toBe('string of length 5')
    expect(describe(3.14159)).toBe('number 3.14')
    expect(describe(new Date('2020-01-01T00:00:00.000Z'))).toBe('date 2020-01-01T00:00:00.000Z')
  })
})

group('type narrowing — edge cases', () => {
  it('isDefined keeps falsy-but-defined values', () => {
    const values: Array<number | null | undefined> = [0, null, 1, undefined]
    expect(values.filter(isDefined)).toEqual([0, 1])
  })

  it('describe handles the empty string and zero', () => {
    expect(describe('')).toBe('string of length 0')
    expect(describe(0)).toBe('number 0.00')
  })

  it('assertNever throws when reached at runtime', () => {
    // Guard behaves (fails on the stub), then the never branch throws.
    expect(isString('x')).toBe(true)
    // Force the never branch via a cast — simulates an unexpected value.
    expect(() => assertNever('boom' as never)).toThrow()
  })
})
