import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { deepEntries, deepMap, findPath, flatten } from '../src/index.js'

const sample = () => ({
  user: { name: 'ada', roles: ['admin', 'dev'] },
  active: true,
})

describe('deepEntries', () => {
  describe('correctness', () => {
    it('lists every leaf with its dotted path in document order', () => {
      expect(deepEntries(sample())).toEqual([
        ['user.name', 'ada'],
        ['user.roles.0', 'admin'],
        ['user.roles.1', 'dev'],
        ['active', true],
      ])
    })
    it('uses numeric segments for array indices (no brackets)', () => {
      expect(deepEntries({ a: { b: [{ c: 1 }] } })).toEqual([['a.b.0.c', 1]])
    })
    it('handles arrays mixed with objects at depth', () => {
      const data = { items: [{ id: 1 }, { id: 2, tags: ['x'] }] }
      expect(deepEntries(data)).toEqual([
        ['items.0.id', 1],
        ['items.1.id', 2],
        ['items.1.tags.0', 'x'],
      ])
    })
  })

  describe('defined behavior for tricky values', () => {
    it('treats null and other primitives as leaves', () => {
      expect(deepEntries({ a: null, b: 0, c: false, d: '' })).toEqual([
        ['a', null],
        ['b', 0],
        ['c', false],
        ['d', ''],
      ])
    })
    it('treats undefined values as leaves', () => {
      expect(deepEntries({ a: undefined })).toEqual([['a', undefined]])
    })
    it('treats functions and exotic objects (Date, Map, class) as leaves', () => {
      const date = new Date(0)
      const map = new Map([['k', 1]])
      const fn = () => 1
      class Widget {
        constructor() {
          this.size = 3
        }
      }
      const widget = new Widget()
      expect(deepEntries({ date, map, fn, widget })).toEqual([
        ['date', date],
        ['map', map],
        ['fn', fn],
        ['widget', widget],
      ])
    })
    it('recurses into null-prototype objects (they are plain)', () => {
      const bare = Object.assign(Object.create(null), { x: 1 })
      expect(deepEntries({ n: bare })).toEqual([['n.x', 1]])
    })
    it('empty object yields no entries; nested empties contribute none', () => {
      expect(deepEntries({})).toEqual([])
      expect(deepEntries({ a: {}, b: [], c: { d: [] }, e: 1 })).toEqual([['e', 1]])
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate a frozen input', () => {
      const data = deepFreeze(sample())
      expect(deepEntries(data)).toHaveLength(4)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(deepEntries, sample())
    })
  })
})

describe('deepMap', () => {
  describe('correctness', () => {
    it('rebuilds the same shape with transformed leaves', () => {
      const upper = deepMap(sample(), (v) =>
        typeof v === 'string' ? v.toUpperCase() : v,
      )
      expect(upper).toEqual({
        user: { name: 'ADA', roles: ['ADMIN', 'DEV'] },
        active: true,
      })
    })
    it('passes the dotted path as the second argument to fn', () => {
      const paths = deepMap({ a: { b: 1 }, c: [2] }, (_v, path) => path)
      expect(paths).toEqual({ a: { b: 'a.b' }, c: ['c.0'] })
    })
    it('preserves arrays as arrays and objects as objects', () => {
      const out = deepMap({ list: [1, 2], obj: { x: 3 } }, (v) => v)
      expect(Array.isArray(out.list)).toBe(true)
      expect(Array.isArray(out.obj)).toBe(false)
    })
    it('rebuilds a top-level array as an array', () => {
      const out = deepMap([1, 2, 3], (v) => v * 10)
      expect(Array.isArray(out)).toBe(true)
      expect(out).toEqual([10, 20, 30])
    })
    it('keeps empty containers in the rebuilt shape', () => {
      const out = deepMap({ a: {}, b: [], e: 1 }, (v) => v)
      expect(out).toEqual({ a: {}, b: [], e: 1 })
      expect(Array.isArray(out.b)).toBe(true)
    })
  })

  describe('purity (must not mutate input)', () => {
    it('runs on a deeply frozen input without throwing', () => {
      const data = deepFreeze(sample())
      expect(() =>
        deepMap(data, (v) => (typeof v === 'string' ? v.toUpperCase() : v)),
      ).not.toThrow()
    })
    it('leaves the original structure and its nested references untouched', () => {
      const inner = { name: 'ada' }
      const list = [1, 2]
      const data = { user: inner, nums: list }
      const out = deepMap(data, (v) => (typeof v === 'number' ? v * 10 : v))

      expect(out).toEqual({ user: { name: 'ada' }, nums: [10, 20] })
      expect(data).toEqual({ user: { name: 'ada' }, nums: [1, 2] })
      // original nested references are the very same objects
      expect(data.user).toBe(inner)
      expect(data.nums).toBe(list)
      // every rebuilt container is a fresh reference
      expect(out).not.toBe(data)
      expect(out.user).not.toBe(inner)
      expect(out.nums).not.toBe(list)
    })
    it('is deterministic across repeated calls', () => {
      const data = sample()
      expect(deepMap(data, (v) => v)).toEqual(deepMap(data, (v) => v))
    })
  })
})

describe('findPath', () => {
  describe('correctness', () => {
    it('returns the first matching leaf path in DFS order', () => {
      const data = sample()
      expect(findPath(data, (v) => v === 'dev')).toBe('user.roles.1')
      expect(findPath(data, (v) => v === 'admin')).toBe('user.roles.0')
      expect(findPath(data, (v) => v === true)).toBe('active')
    })
    it('returns null when nothing matches', () => {
      expect(findPath({ a: 1, b: { c: 2 } }, (v) => v === 99)).toBe(null)
      expect(findPath({}, () => true)).toBe(null)
    })
    it('can match null and undefined leaves', () => {
      expect(findPath({ a: { b: null }, c: 5 }, (v) => v === null)).toBe('a.b')
      expect(findPath({ a: undefined }, (v) => v === undefined)).toBe('a')
    })
  })

  describe('short-circuits — does not enumerate the whole tree', () => {
    // A genuine short-circuit returns up the stack the instant it matches and never
    // visits later siblings. `deepEntries(...).find(...)` would build the full list
    // first, reading the poisoned getter and throwing. The correct answer must not.
    it('stops before visiting a later sibling subtree', () => {
      const poison = {
        get boom() {
          throw new Error('findPath visited a subtree after the match')
        },
      }
      const data = { a: { x: 1 }, b: poison }
      expect(findPath(data, (v) => v === 1)).toBe('a.x')
    })
    it('returns the earliest match when several would satisfy the predicate', () => {
      const data = { first: 5, mid: { deep: 5 }, last: 5 }
      expect(findPath(data, (v) => v === 5)).toBe('first')
    })
  })

  describe('determinism', () => {
    it('is deterministic across repeated calls', () => {
      const data = sample()
      const pred = (v) => v === 'dev'
      expect(findPath(data, pred)).toBe(findPath(data, pred))
    })
  })
})

describe('flatten', () => {
  describe('correctness', () => {
    it('maps each dotted path to its leaf value', () => {
      expect(flatten(sample())).toEqual({
        'user.name': 'ada',
        'user.roles.0': 'admin',
        'user.roles.1': 'dev',
        'active': true,
      })
    })
    it('null and primitives are leaves; empty containers contribute nothing', () => {
      expect(flatten({ a: null })).toEqual({ a: null })
      expect(flatten({})).toEqual({})
      expect(flatten({ a: {}, b: [], c: { d: [] }, e: 1 })).toEqual({ e: 1 })
    })
  })

  describe('purity & determinism', () => {
    it('does not mutate a frozen input', () => {
      const data = deepFreeze(sample())
      expect(Object.keys(flatten(data))).toHaveLength(4)
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(flatten, sample())
    })
  })
})

describe('scale & depth (recurses beyond one level, at width)', () => {
  it('walks a structure nested ~500 levels deep', () => {
    // { a: { a: { a: ... { a: 'leaf' } } } } — a shallow walk finds no leaf.
    let node = 'leaf'
    for (let i = 0; i < 500; i++) node = { a: node }
    const [[path, value]] = deepEntries(node)
    expect(value).toBe('leaf')
    expect(path).toBe(Array.from({ length: 500 }, () => 'a').join('.')) // 500 'a' segments
  })

  it('visits all siblings across a very wide array', () => {
    const big = Array.from({ length: 10_000 }, (_, i) => i)
    const flat = flatten({ items: big })
    expect(Object.keys(flat)).toHaveLength(10_000)
    expect(flat['items.0']).toBe(0)
    expect(flat['items.9999']).toBe(9999)
  })

  it('deepMap rebuilds a very wide array faithfully', () => {
    const big = Array.from({ length: 10_000 }, (_, i) => i)
    const out = deepMap({ items: big }, (v) => (typeof v === 'number' ? v + 1 : v))
    expect(Array.isArray(out.items)).toBe(true)
    expect(out.items).toHaveLength(10_000)
    expect(out.items[0]).toBe(1)
    expect(out.items[9999]).toBe(10_000)
  })
})
