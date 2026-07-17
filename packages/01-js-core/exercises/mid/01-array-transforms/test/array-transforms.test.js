import { describe, expect, it } from 'vitest'
import { countBy, maxBy, pluck, sortByKey, sumBy } from '../src/index.js'

const people = [
  { name: 'Ada', age: 36 },
  { name: 'Grace', age: 45 },
  { name: 'Alan', age: 41 },
]

describe('array-transforms — normal cases', () => {
  it('sumBy adds up a projected number', () => {
    expect(sumBy(people, (p) => p.age)).toBe(122)
    expect(sumBy([1, 2, 3], (n) => n)).toBe(6)
  })

  it('maxBy returns the element with the largest projection', () => {
    expect(maxBy(people, (p) => p.age)).toEqual({ name: 'Grace', age: 45 })
  })

  it('countBy groups by a stringified projection', () => {
    expect(countBy(people, (p) => p.age > 40)).toEqual({ false: 1, true: 2 })
    expect(countBy(['a', 'bb', 'cc', 'd'], (s) => s.length)).toEqual({ 1: 2, 2: 2 })
  })

  it('countBy returns a plain object', () => {
    const result = countBy(people, (p) => p.name[0])
    expect(result).toEqual({ A: 2, G: 1 })
    expect(typeof result).toBe('object')
  })

  it('pluck extracts a key from every element', () => {
    expect(pluck(people, 'name')).toEqual(['Ada', 'Grace', 'Alan'])
    expect(pluck(people, 'age')).toEqual([36, 45, 41])
  })

  it('sortByKey sorts ascending by default', () => {
    expect(pluck(sortByKey(people, 'age'), 'name')).toEqual(['Ada', 'Alan', 'Grace'])
  })

  it('sortByKey sorts descending when asked', () => {
    expect(pluck(sortByKey(people, 'age', 'desc'), 'name')).toEqual([
      'Grace',
      'Alan',
      'Ada',
    ])
  })
})

describe('array-transforms — edge cases', () => {
  it('handles empty arrays', () => {
    expect(sumBy([], (x) => x)).toBe(0)
    expect(maxBy([], (x) => x)).toBeUndefined()
    expect(countBy([], (x) => x)).toEqual({})
    expect(pluck([], 'name')).toEqual([])
    expect(sortByKey([], 'age')).toEqual([])
  })

  it('maxBy resolves ties to the first matching element', () => {
    const items = [
      { id: 'a', score: 10 },
      { id: 'b', score: 10 },
      { id: 'c', score: 5 },
    ]
    expect(maxBy(items, (x) => x.score).id).toBe('a')
  })

  it('pluck yields undefined for missing keys', () => {
    const mixed = [{ a: 1 }, { b: 2 }]
    expect(pluck(mixed, 'a')).toEqual([1, undefined])
  })

  it('sortByKey is stable for equal keys', () => {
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

  it('sortByKey does not mutate the input array', () => {
    const original = [{ n: 3 }, { n: 1 }, { n: 2 }]
    const snapshot = [...original]
    const sorted = sortByKey(original, 'n')
    expect(original).toEqual(snapshot)
    expect(sorted).not.toBe(original)
  })
})
