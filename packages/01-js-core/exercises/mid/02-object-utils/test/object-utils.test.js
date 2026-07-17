import { describe, expect, it } from 'vitest'
import { getPath, mapValues, omit, pick, shallowMerge } from '../src/index.js'

describe('object-utils — normal cases', () => {
  it('pick keeps only the requested keys', () => {
    expect(pick({ a: 1, b: 2, c: 3 }, ['a', 'c'])).toEqual({ a: 1, c: 3 })
  })

  it('omit drops the requested keys', () => {
    expect(omit({ a: 1, b: 2, c: 3 }, ['b'])).toEqual({ a: 1, c: 3 })
  })

  it('shallowMerge combines objects, later wins', () => {
    expect(shallowMerge({ a: 1, b: 1 }, { b: 2, c: 3 })).toEqual({ a: 1, b: 2, c: 3 })
  })

  it('getPath reads a nested value', () => {
    expect(getPath({ a: { b: { c: 42 } } }, 'a.b.c')).toBe(42)
  })

  it('getPath reads a single-segment path', () => {
    expect(getPath({ a: 1 }, 'a')).toBe(1)
  })

  it('mapValues transforms every value', () => {
    expect(mapValues({ x: 1, y: 2 }, (v) => v * 10)).toEqual({ x: 10, y: 20 })
  })

  it('mapValues passes the key as the second argument', () => {
    expect(mapValues({ a: 1, b: 2 }, (v, k) => `${k}=${v}`)).toEqual({
      a: 'a=1',
      b: 'b=2',
    })
  })
})

describe('object-utils — edge cases', () => {
  it('pick skips keys not present as own properties', () => {
    const result = pick({ a: 1 }, ['a', 'missing'])
    expect(result).toEqual({ a: 1 })
    expect('missing' in result).toBe(false)
  })

  it('getPath returns the fallback when a segment is missing', () => {
    expect(getPath({ a: {} }, 'a.b.c', 'none')).toBe('none')
    expect(getPath({ a: null }, 'a.b', 'fb')).toBe('fb')
    expect(getPath({}, 'a.b.c')).toBeUndefined()
  })

  it('shallowMerge ignores null and undefined arguments', () => {
    expect(shallowMerge(null, { a: 1 }, undefined, { b: 2 })).toEqual({ a: 1, b: 2 })
    expect(shallowMerge()).toEqual({})
  })

  it('own properties only: inherited keys are ignored', () => {
    const proto = { inherited: 'x' }
    const obj = Object.create(proto)
    obj.own = 'y'
    expect(pick(obj, ['inherited', 'own'])).toEqual({ own: 'y' })
    expect(omit(obj, [])).toEqual({ own: 'y' })
    expect(mapValues(obj, (v) => v)).toEqual({ own: 'y' })
  })

  it('handles empty inputs', () => {
    expect(pick({}, ['a'])).toEqual({})
    expect(omit({}, ['a'])).toEqual({})
    expect(mapValues({}, (v) => v)).toEqual({})
  })

  it('does not mutate its inputs', () => {
    const src = { a: 1, b: 2 }
    pick(src, ['a'])
    omit(src, ['a'])
    mapValues(src, (v) => v * 2)
    expect(src).toEqual({ a: 1, b: 2 })
  })
})
