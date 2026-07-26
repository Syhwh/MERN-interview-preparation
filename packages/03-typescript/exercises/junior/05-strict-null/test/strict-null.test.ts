import { describe, expect, it } from 'vitest'
import {
  directlyReturnsNullishCoalescing,
  directlyReturnsOptionalCallCoalesced,
  findFunction,
  loadSelectedImplementation,
  unsafeTypeConstructs,
} from '#source-policy'
import { orDefault, pluck, safeUpper } from '#ex/junior/05-strict-null'

describe('strict-null source policy', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('safeUpper uses optional chaining and nullish coalescing', () => {
    const implementation = findFunction(sourceFile, 'safeUpper')
    expect(
      directlyReturnsOptionalCallCoalesced(implementation, 's'),
      'safeUpper must directly return an optional-chain result coalesced with ??',
    ).toBe(true)
  })

  it('orDefault uses nullish coalescing rather than boolean fallback', () => {
    const implementation = findFunction(sourceFile, 'orDefault')
    expect(
      directlyReturnsNullishCoalescing(implementation, 'x'),
      'orDefault must directly return x ?? fallback',
    ).toBe(true)
  })

  it('uses neither any nor non-null assertions anywhere in the exercise', () => {
    const constructs = unsafeTypeConstructs(sourceFile)
    expect(
      constructs,
      '05-strict-null forbids any across the selected implementation',
    ).not.toContain('any')
    expect(
      constructs,
      '05-strict-null forbids non-null assertions across the selected implementation',
    ).not.toContain('non-null-assertion')
  })
})

describe('safeUpper — optional param + ?. + ??', () => {
  it('upper-cases a present string', () => {
    expect(safeUpper('hi')).toBe('HI')
  })

  it('returns "" when called with no argument', () => {
    expect(safeUpper()).toBe('')
  })

  it('returns "" when called with undefined', () => {
    expect(safeUpper(undefined)).toBe('')
  })

  it('handles the empty string (already "", stays "")', () => {
    expect(safeUpper('')).toBe('')
  })
})

describe('orDefault — ?? keeps falsy-but-present values', () => {
  it('returns x when it is present', () => {
    expect(orDefault('value', 'fallback')).toBe('value')
  })

  it('returns the fallback for null', () => {
    expect(orDefault(null, 'fallback')).toBe('fallback')
  })

  it('returns the fallback for undefined', () => {
    expect(orDefault(undefined, 'fallback')).toBe('fallback')
  })

  it('keeps 0 (a present value, not nullish)', () => {
    expect(orDefault(0, 99)).toBe(0)
  })

  it('keeps the empty string (present, not nullish)', () => {
    expect(orDefault('', 'fallback')).toBe('')
  })

  it('keeps false (present, not nullish)', () => {
    expect(orDefault(false, true)).toBe(false)
  })
})

describe('pluck — indexing may miss (T | undefined)', () => {
  it('returns the value for a present key', () => {
    expect(pluck({ a: 1, b: 2 }, 'a')).toBe(1)
  })

  it('returns undefined for a missing key', () => {
    expect(pluck({ a: 1 }, 'missing')).toBeUndefined()
  })

  it('returns a stored falsy value rather than treating it as absent', () => {
    expect(pluck({ a: 0 }, 'a')).toBe(0)
    expect(pluck({ a: '' }, 'a')).toBe('')
  })
})
