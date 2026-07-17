import { describe, expect, it } from 'vitest'
import { deepEntries, deepMap, findPath, flatten } from '../src/index.js'

describe('recursion-nested-walk — normal cases', () => {
  it('deepEntries lists every leaf with its dotted path in document order', () => {
    const data = {
      user: { name: 'ada', roles: ['admin', 'dev'] },
      active: true,
    }
    expect(deepEntries(data)).toEqual([
      ['user.name', 'ada'],
      ['user.roles.0', 'admin'],
      ['user.roles.1', 'dev'],
      ['active', true],
    ])
  })

  it('deepEntries uses numeric segments for array indices', () => {
    expect(deepEntries({ a: { b: [{ c: 1 }] } })).toEqual([['a.b.0.c', 1]])
  })

  it('deepMap rebuilds the same shape with transformed leaves', () => {
    const data = { user: { name: 'ada', roles: ['admin', 'dev'] }, active: true }
    const upper = deepMap(data, (v) => (typeof v === 'string' ? v.toUpperCase() : v))
    expect(upper).toEqual({
      user: { name: 'ADA', roles: ['ADMIN', 'DEV'] },
      active: true,
    })
  })

  it('deepMap passes the path as the second argument to fn', () => {
    const data = { a: { b: 1 }, c: [2] }
    const paths = deepMap(data, (_v, path) => path)
    expect(paths).toEqual({ a: { b: 'a.b' }, c: ['c.0'] })
  })

  it('deepMap preserves arrays as arrays and objects as objects', () => {
    const out = deepMap({ list: [1, 2], obj: { x: 3 } }, (v) => v)
    expect(Array.isArray(out.list)).toBe(true)
    expect(Array.isArray(out.obj)).toBe(false)
  })

  it('findPath returns the first matching leaf path', () => {
    const data = { user: { name: 'ada', roles: ['admin', 'dev'] }, active: true }
    expect(findPath(data, (v) => v === 'dev')).toBe('user.roles.1')
    expect(findPath(data, (v) => v === true)).toBe('active')
  })

  it('flatten maps each dotted path to its leaf value', () => {
    const data = { user: { name: 'ada', roles: ['admin', 'dev'] }, active: true }
    expect(flatten(data)).toEqual({
      'user.name': 'ada',
      'user.roles.0': 'admin',
      'user.roles.1': 'dev',
      'active': true,
    })
  })
})

describe('recursion-nested-walk — edge cases', () => {
  it('treats null and other primitives as leaves', () => {
    expect(deepEntries({ a: null, b: 0, c: false })).toEqual([
      ['a', null],
      ['b', 0],
      ['c', false],
    ])
    expect(flatten({ a: null })).toEqual({ a: null })
  })

  it('handles arrays mixed with objects at depth', () => {
    const data = { items: [{ id: 1 }, { id: 2, tags: ['x'] }] }
    expect(deepEntries(data)).toEqual([
      ['items.0.id', 1],
      ['items.1.id', 2],
      ['items.1.tags.0', 'x'],
    ])
  })

  it('empty object yields empty results', () => {
    expect(deepEntries({})).toEqual([])
    expect(deepMap({}, (v) => v)).toEqual({})
    expect(flatten({})).toEqual({})
    expect(findPath({}, () => true)).toBe(null)
  })

  it('nested empties contribute no leaves', () => {
    const data = { a: {}, b: [], c: { d: [] }, e: 1 }
    expect(deepEntries(data)).toEqual([['e', 1]])
    expect(flatten(data)).toEqual({ e: 1 })
  })

  it('deepMap keeps empty containers in the rebuilt shape', () => {
    const out = deepMap({ a: {}, b: [], e: 1 }, (v) => v)
    expect(out).toEqual({ a: {}, b: [], e: 1 })
    expect(Array.isArray(out.b)).toBe(true)
  })

  it('findPath returns null when nothing matches', () => {
    const data = { a: 1, b: { c: 2 } }
    expect(findPath(data, (v) => v === 99)).toBe(null)
  })

  it('findPath short-circuits and can match null leaves', () => {
    expect(findPath({ a: { b: null }, c: 5 }, (v) => v === null)).toBe('a.b')
  })

  it('deepMap does not mutate the input', () => {
    const inner = { name: 'ada' }
    const list = [1, 2]
    const data = { user: inner, nums: list }
    const out = deepMap(data, (v) => (typeof v === 'number' ? v * 10 : v))

    // Result reflects the transform...
    expect(out).toEqual({ user: { name: 'ada' }, nums: [10, 20] })
    // ...but the original structure is untouched, references and all.
    expect(data).toEqual({ user: { name: 'ada' }, nums: [1, 2] })
    expect(data.user).toBe(inner)
    expect(data.nums).toBe(list)
    expect(out).not.toBe(data)
    expect(out.user).not.toBe(inner)
    expect(out.nums).not.toBe(list)
  })
})
