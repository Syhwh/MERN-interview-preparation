import { describe, expect, it } from 'vitest'
import {
  findFunction,
  hasTypeofGuardFor,
  loadSelectedImplementation,
  unsafeTypeConstructs,
} from '#source-policy'
import { describeValue, format, lengthOf } from '#ex/junior/04-typeof-narrowing'

describe('typeof narrowing source policy', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  for (const functionName of ['format', 'lengthOf', 'describeValue']) {
    it(`${functionName} narrows x with typeof and uses no unsafe type escape`, () => {
      const implementation = findFunction(sourceFile, functionName)
      expect(
        hasTypeofGuardFor(implementation, 'x'),
        `${functionName} must guard on typeof x in an if condition`,
      ).toBe(true)
    })
  }

  it('uses no any, assertions, or non-null assertions anywhere in the exercise', () => {
    expect(
      unsafeTypeConstructs(sourceFile),
      '04-typeof-narrowing forbids any, as/type assertions, and non-null assertions across the implementation',
    ).toEqual([])
  })
})

describe('format — narrows a string | number union', () => {
  it('upper-cases a string', () => {
    expect(format('hello')).toBe('HELLO')
  })

  it('leaves an already-upper string unchanged', () => {
    expect(format('HI')).toBe('HI')
  })

  it('formats a number to two decimals', () => {
    expect(format(3.14159)).toBe('3.14')
  })

  it('formats a whole number with two decimals', () => {
    expect(format(0)).toBe('0.00')
  })
})

describe('lengthOf — narrows string | unknown[]', () => {
  it('counts characters in a string', () => {
    expect(lengthOf('abc')).toBe(3)
  })

  it('ignores surrounding whitespace on a string (trims first)', () => {
    expect(lengthOf('  hi  ')).toBe(2)
  })

  it('is 0 for an empty string', () => {
    expect(lengthOf('')).toBe(0)
  })

  it('counts elements in an array', () => {
    expect(lengthOf([1, 2, 3, 4])).toBe(4)
  })

  it('is 0 for an empty array', () => {
    expect(lengthOf([])).toBe(0)
  })
})

describe('describeValue — narrows string | number | null', () => {
  it('describes null as "nothing"', () => {
    expect(describeValue(null)).toBe('nothing')
  })

  it('describes a string', () => {
    expect(describeValue('hi')).toBe('string: hi')
  })

  it('describes the empty string (not treated as null)', () => {
    expect(describeValue('')).toBe('string: ')
  })

  it('describes a number', () => {
    expect(describeValue(42)).toBe('number: 42')
  })

  it('describes 0 (a falsy number, not "nothing")', () => {
    expect(describeValue(0)).toBe('number: 0')
  })
})
