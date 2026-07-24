import { describe, expect, it } from 'vitest'
import { entries, getName, hasKey, safeCity } from '../src/index.js'

describe('getName', () => {
  it('reads the name from a normal object', () => {
    expect(getName({ name: 'Ada' })).toBe('Ada')
  })
  it('works for several representative objects', () => {
    expect(getName({ name: 'Grace', role: 'dev' })).toBe('Grace')
    expect(getName({ name: '' })).toBe('')
  })
  it('returns undefined when the object has no name field', () => {
    expect(getName({ role: 'dev' })).toBeUndefined()
  })
  it('returns undefined instead of throwing when there is no object', () => {
    // The point of `?.`: reading `.name` off null/undefined must NOT throw here.
    expect(getName(null)).toBeUndefined()
    expect(getName(undefined)).toBeUndefined()
  })
})

describe('safeCity', () => {
  it('reads the nested city when the whole path exists', () => {
    expect(safeCity({ address: { city: 'Paris' } })).toBe('Paris')
  })
  it('returns undefined when address is missing', () => {
    // A plain user.address.city would throw here — optional chaining must not.
    expect(safeCity({ name: 'Ada' })).toBeUndefined()
  })
  it('returns undefined when there is no user at all', () => {
    expect(safeCity(null)).toBeUndefined()
    expect(safeCity(undefined)).toBeUndefined()
  })
  it('returns undefined when address exists but has no city', () => {
    expect(safeCity({ address: { zip: '75001' } })).toBeUndefined()
  })
})

describe('entries', () => {
  it('returns the key/value pairs of the object', () => {
    expect(entries({ a: 1, b: 2 })).toEqual([
      ['a', 1],
      ['b', 2],
    ])
  })
  it('returns an empty array for an empty object', () => {
    expect(entries({})).toEqual([])
  })
  it('works for several representative objects', () => {
    expect(entries({ name: 'Ada' })).toEqual([['name', 'Ada']])
    expect(entries({ x: true, y: null })).toEqual([
      ['x', true],
      ['y', null],
    ])
  })
})

describe('hasKey', () => {
  it('is true for a key the object owns', () => {
    expect(hasKey({ a: 1 }, 'a')).toBe(true)
  })
  it('is true even when the value is undefined (the key still exists)', () => {
    expect(hasKey({ a: undefined }, 'a')).toBe(true)
  })
  it('is false for a key the object does not have', () => {
    expect(hasKey({ a: 1 }, 'b')).toBe(false)
  })
  it('is false for inherited keys like toString — OWN properties only', () => {
    // `'toString' in {}` is true (inherited); an own-property check must be false.
    expect(hasKey({}, 'toString')).toBe(false)
  })
})
