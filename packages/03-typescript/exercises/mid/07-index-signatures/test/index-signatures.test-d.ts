import { describe, expectTypeOf, it } from 'vitest'
import { countBy, safeGet, type Dictionary } from '#ex/mid/07-index-signatures'

describe('Dictionary<T>', () => {
  it('is a string-keyed record of T', () => {
    expectTypeOf<Dictionary<number>>().toEqualTypeOf<Record<string, number>>()
  })
})

describe('countBy — type level', () => {
  it('returns a string-keyed record of counts', () => {
    expectTypeOf(countBy(['a'], (s) => s)).toEqualTypeOf<Record<string, number>>()
  })
})

describe('safeGet — type level', () => {
  it('returns T | undefined, honoring noUncheckedIndexedAccess', () => {
    const dict: Record<string, number> = { a: 1 }
    expectTypeOf(safeGet(dict, 'a')).toEqualTypeOf<number | undefined>()
  })

  it('a raw index read is already T | undefined', () => {
    const dict: Dictionary<string> = { a: 'x' }
    expectTypeOf(dict['a']).toEqualTypeOf<string | undefined>()
  })
})
