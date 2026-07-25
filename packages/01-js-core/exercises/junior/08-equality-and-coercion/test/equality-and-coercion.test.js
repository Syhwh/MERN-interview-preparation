import { describe, expect, it } from 'vitest'
import { areSame, isBlank, strictVsLoose } from '../src/index.js'

describe('areSame', () => {
  it('is true for equal primitives and false for unequal ones', () => {
    expect(areSame(1, 1)).toBe(true)
    expect(areSame('a', 'a')).toBe(true)
    expect(areSame(1, 2)).toBe(false)
  })
  it('treats NaN as the same value as NaN (unlike ===)', () => {
    // NaN === NaN is false; SameValueZero fixes exactly this case.
    expect(areSame(NaN, NaN)).toBe(true)
  })
  it('treats +0 and -0 as the same value', () => {
    expect(areSame(0, -0)).toBe(true)
    expect(areSame(-0, 0)).toBe(true)
  })
  it('does NOT coerce across types', () => {
    // areSame is strict-with-a-NaN-fix, not loose: no 1 == '1' coercion.
    expect(areSame(1, '1')).toBe(false)
    expect(areSame(0, false)).toBe(false)
    expect(areSame(null, undefined)).toBe(false)
  })
  it('compares object references by identity', () => {
    const obj = { a: 1 }
    expect(areSame(obj, obj)).toBe(true)
    expect(areSame({ a: 1 }, { a: 1 })).toBe(false)
  })
})

describe('isBlank', () => {
  it('is true for null and undefined', () => {
    expect(isBlank(null)).toBe(true)
    expect(isBlank(undefined)).toBe(true)
  })
  it('is true for an empty string and a whitespace-only string', () => {
    expect(isBlank('')).toBe(true)
    expect(isBlank('   ')).toBe(true)
    expect(isBlank('\t\n ')).toBe(true)
  })
  it('is false for 0 and false — falsy is not the same as blank', () => {
    // The classic trap: `if (!x)` would wrongly treat these as blank. isBlank must not.
    expect(isBlank(0)).toBe(false)
    expect(isBlank(false)).toBe(false)
  })
  it('is false for a non-empty string', () => {
    expect(isBlank('hi')).toBe(false)
    expect(isBlank(' a ')).toBe(false)
  })
})

describe('strictVsLoose', () => {
  it('returns both the loose and strict comparison results', () => {
    expect(strictVsLoose(1, 1)).toEqual({ loose: true, strict: true })
  })
  it('shows where coercion makes loose and strict disagree', () => {
    expect(strictVsLoose(1, '1')).toEqual({ loose: true, strict: false })
    expect(strictVsLoose(null, undefined)).toEqual({ loose: true, strict: false })
  })
  it('reports both false when the values differ under both rules', () => {
    expect(strictVsLoose(1, 2)).toEqual({ loose: false, strict: false })
  })
  it('reports NaN as unequal under both rules', () => {
    expect(strictVsLoose(NaN, NaN)).toEqual({ loose: false, strict: false })
  })
})
