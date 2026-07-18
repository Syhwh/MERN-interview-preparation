import { describe, expect, it } from 'vitest'
import { deepFreeze, expectDeterministic } from '#test-helpers'
import { countBy, maxBy, pluck, sortByKey, sumBy } from '../src/index.js'

const people = deepFreeze([
  { name: 'Ada', age: 36 },
  { name: 'Grace', age: 45 },
  { name: 'Alan', age: 41 },
])

describe('sumBy', () => {
  describe('correctness', () => {
    it('sums a projected number across records', () => {
      expect(sumBy(people, (p) => p.age)).toBe(122)
    })
    it('sums several representative arrays (not one lucky value)', () => {
      expect(sumBy([1, 2, 3], (n) => n)).toBe(6)
      expect(sumBy([10, 20, 30, 40], (n) => n)).toBe(100)
      expect(sumBy([{ q: 2 }, { q: 5 }], (x) => x.q * 2)).toBe(14)
    })
    it('handles negatives and decimals', () => {
      expect(sumBy([1.5, 2.5, -4], (n) => n)).toBe(0)
      expect(sumBy([-1, -2, -3], (n) => n)).toBe(-6)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array is 0', () => {
      expect(sumBy([], (x) => x)).toBe(0)
    })
    it('a single element returns its projection', () => {
      expect(sumBy([{ v: 7 }], (x) => x.v)).toBe(7)
    })
    it('propagates NaN rather than skipping it', () => {
      expect(sumBy([1, 2], () => Number.NaN)).toBeNaN()
    })
    it('does not coerce strings — fn controls the numeric projection', () => {
      // The projection function is authoritative; sumBy adds numbers only.
      expect(sumBy(['1', '2', '3'], (s) => Number(s))).toBe(6)
    })
  })

  describe('quality', () => {
    it('does not mutate a frozen input array', () => {
      expect(() => sumBy(people, (p) => p.age)).not.toThrow()
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(sumBy, people, (p) => p.age)
    })
  })
})

describe('maxBy', () => {
  describe('correctness', () => {
    it('returns the element with the largest projection', () => {
      expect(maxBy(people, (p) => p.age)).toEqual({ name: 'Grace', age: 45 })
    })
    it('works when the max is the first or the last element', () => {
      const asc = [{ n: 1 }, { n: 2 }, { n: 3 }]
      const desc = [{ n: 3 }, { n: 2 }, { n: 1 }]
      expect(maxBy(asc, (x) => x.n)).toEqual({ n: 3 })
      expect(maxBy(desc, (x) => x.n)).toEqual({ n: 3 })
    })
    it('returns the original element reference, not a copy', () => {
      const best = people[1]
      expect(maxBy(people, (p) => p.age)).toBe(best)
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array is undefined', () => {
      expect(maxBy([], (x) => x)).toBeUndefined()
    })
    it('a single-element array returns that element', () => {
      const only = { id: 'solo', score: -99 }
      expect(maxBy([only], (x) => x.score)).toBe(only)
    })
    it('resolves ties to the FIRST matching element', () => {
      const items = [
        { id: 'a', score: 10 },
        { id: 'b', score: 10 },
        { id: 'c', score: 5 },
      ]
      expect(maxBy(items, (x) => x.score).id).toBe('a')
    })
    it('a NaN projection never wins over a real number', () => {
      const items = [{ n: 3 }, { n: Number.NaN }, { n: 5 }]
      expect(maxBy(items, (x) => x.n)).toEqual({ n: 5 })
    })
    it('an all-NaN projection falls back to the first element', () => {
      const items = [{ id: 'a' }, { id: 'b' }]
      expect(maxBy(items, () => Number.NaN).id).toBe('a')
    })
  })

  describe('quality', () => {
    it('does not mutate a frozen input array', () => {
      expect(() => maxBy(people, (p) => p.age)).not.toThrow()
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(maxBy, people, (p) => p.age)
    })
  })
})

describe('countBy', () => {
  describe('correctness', () => {
    it('groups by a stringified boolean projection', () => {
      expect(countBy(people, (p) => p.age > 40)).toEqual({ false: 1, true: 2 })
    })
    it('groups by a numeric projection', () => {
      expect(countBy(['a', 'bb', 'cc', 'd'], (s) => s.length)).toEqual({
        1: 2,
        2: 2,
      })
    })
    it('returns something that behaves like a plain object map', () => {
      const result = countBy(people, (p) => p.name[0])
      expect(result).toEqual({ A: 2, G: 1 })
      expect(typeof result).toBe('object')
      expect(result).not.toBeNull()
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array is an empty map', () => {
      expect(countBy([], (x) => x)).toEqual({})
    })
    it('stringifies null / undefined / NaN projections', () => {
      const vals = [null, undefined, Number.NaN, null]
      expect(countBy(vals, (x) => x)).toEqual({ null: 2, undefined: 1, NaN: 1 })
    })
    it('stringifies objects to [object Object]', () => {
      expect(countBy([{}, {}, {}], (x) => x)).toEqual({ '[object Object]': 3 })
    })
    it('collapses distinct values that share a String() form', () => {
      // 1 (number) and '1' (string) both stringify to '1'.
      expect(countBy([1, '1', 1], (x) => x)).toEqual({ 1: 3 })
    })
  })

  describe('quality', () => {
    it('does not mutate a frozen input array', () => {
      expect(() => countBy(people, (p) => p.age > 40)).not.toThrow()
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(countBy, people, (p) => p.age > 40)
    })
  })
})

describe('pluck', () => {
  describe('correctness', () => {
    it('extracts a key from every element', () => {
      expect(pluck(people, 'name')).toEqual(['Ada', 'Grace', 'Alan'])
      expect(pluck(people, 'age')).toEqual([36, 45, 41])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array yields empty array', () => {
      expect(pluck([], 'name')).toEqual([])
    })
    it('yields undefined for elements missing the key', () => {
      const mixed = [{ a: 1 }, { b: 2 }, { a: 3 }]
      expect(pluck(mixed, 'a')).toEqual([1, undefined, 3])
    })
    it('preserves falsy values (0, "", false, null) faithfully', () => {
      const rows = [{ v: 0 }, { v: '' }, { v: false }, { v: null }]
      expect(pluck(rows, 'v')).toEqual([0, '', false, null])
    })
  })

  describe('quality', () => {
    it('returns a NEW array, never the input', () => {
      const arr = [{ v: 1 }]
      expect(pluck(arr, 'v')).not.toBe(arr)
    })
    it('does not mutate a frozen input array', () => {
      expect(() => pluck(people, 'name')).not.toThrow()
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(pluck, people, 'name')
    })
  })
})

describe('sortByKey', () => {
  describe('correctness', () => {
    it('sorts ascending by default', () => {
      expect(pluck(sortByKey(people, 'age'), 'name')).toEqual([
        'Ada',
        'Alan',
        'Grace',
      ])
    })
    it('sorts descending when asked', () => {
      expect(pluck(sortByKey(people, 'age', 'desc'), 'name')).toEqual([
        'Grace',
        'Alan',
        'Ada',
      ])
    })
    it('sorts string keys lexically', () => {
      expect(pluck(sortByKey(people, 'name'), 'name')).toEqual([
        'Ada',
        'Alan',
        'Grace',
      ])
    })
  })

  describe('defined behavior for tricky inputs', () => {
    it('empty array yields empty array', () => {
      expect(sortByKey([], 'age')).toEqual([])
    })
    it('a single element is returned in a new one-element array', () => {
      const arr = [{ age: 5 }]
      const out = sortByKey(arr, 'age')
      expect(out).toEqual([{ age: 5 }])
      expect(out).not.toBe(arr)
    })
    it('treats missing keys (undefined) as mutually equal, order preserved', () => {
      const rows = [
        { id: 'a' },
        { id: 'b', age: 1 },
        { id: 'c' },
        { id: 'd', age: 0 },
      ]
      // Present keys sort among themselves; undefined keys neither < nor > anything,
      // so they hold their relative position (stable).
      const out = pluck(sortByKey(rows, 'age'), 'id')
      // 'a' and 'c' (undefined) keep original order relative to each other.
      expect(out.indexOf('a')).toBeLessThan(out.indexOf('c'))
    })
  })

  describe('stability (unambiguous — pinned)', () => {
    it('is stable for equal keys in ascending order', () => {
      const rows = [
        { k: 1, tag: 'first' },
        { k: 1, tag: 'second' },
        { k: 1, tag: 'third' },
        { k: 0, tag: 'zero' },
      ]
      expect(pluck(sortByKey(rows, 'k'), 'tag')).toEqual([
        'zero',
        'first',
        'second',
        'third',
      ])
    })
    it('is stable for equal keys in DESCENDING order (sign-flip, not reverse)', () => {
      // A sort-then-reverse desc would scramble the equal-key run to third,second,first.
      const rows = [
        { k: 1, tag: 'first' },
        { k: 1, tag: 'second' },
        { k: 1, tag: 'third' },
        { k: 2, tag: 'top' },
      ]
      expect(pluck(sortByKey(rows, 'k', 'desc'), 'tag')).toEqual([
        'top',
        'first',
        'second',
        'third',
      ])
    })
  })

  describe('purity', () => {
    it('does not mutate the input array (returns a new array)', () => {
      const original = [{ n: 3 }, { n: 1 }, { n: 2 }]
      const snapshot = [...original]
      const sorted = sortByKey(original, 'n')
      expect(original).toEqual(snapshot)
      expect(sorted).not.toBe(original)
    })
    it('runs against a deeply frozen input without throwing', () => {
      const frozen = deepFreeze([{ n: 3 }, { n: 1 }, { n: 2 }])
      expect(pluck(sortByKey(frozen, 'n'), 'n')).toEqual([1, 2, 3])
    })
  })

  describe('robustness (large input, stable)', () => {
    it('keeps equal-key runs ordered across a large array', () => {
      // 5000 rows, only two distinct keys, each tagged with its original index.
      const rows = Array.from({ length: 5000 }, (_, i) => ({
        k: i % 2,
        i,
      }))
      const sorted = sortByKey(rows, 'k')
      const evens = sorted.filter((r) => r.k === 0).map((r) => r.i)
      const odds = sorted.filter((r) => r.k === 1).map((r) => r.i)
      // all k=0 come before k=1, and within each group original index is ascending.
      expect(sorted[0].k).toBe(0)
      expect(sorted[sorted.length - 1].k).toBe(1)
      expect(evens).toEqual([...evens].sort((a, b) => a - b))
      expect(odds).toEqual([...odds].sort((a, b) => a - b))
    })
    it('is deterministic across repeated calls', () => {
      expectDeterministic(sortByKey, people, 'age')
    })
  })
})
