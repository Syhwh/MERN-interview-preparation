import { describe, expect, it } from 'vitest'
import { countDeep, countOccurrences, maxDepth } from '../src/index.js'

describe('recursion-counting — normal cases', () => {
  it('countDeep counts matching leaves across nested arrays', () => {
    expect(countDeep([1, [2, [3, 4]], 5], (x) => x > 2)).toBe(3)
    expect(countDeep([1, 2, 3, 4], (x) => x % 2 === 0)).toBe(2)
  })

  it('countDeep walks mixed arrays and objects, testing only leaves', () => {
    const data = { a: 1, b: { c: 2, d: [3, 4] }, e: [{ f: 5 }] }
    expect(countDeep(data, Number.isInteger)).toBe(5)
    // Containers are never passed to the predicate.
    expect(countDeep(data, (x) => typeof x === 'object')).toBe(0)
  })

  it('countDeep on a flat leaf tests the value itself', () => {
    expect(countDeep(7, (x) => x === 7)).toBe(1)
    expect(countDeep(7, (x) => x === 8)).toBe(0)
  })

  it('countOccurrences counts a target at any depth', () => {
    expect(countOccurrences([1, [1, { x: 1, y: 2 }]], 1)).toBe(3)
    expect(countOccurrences({ a: 'z', b: ['z', ['z']] }, 'z')).toBe(3)
    expect(countOccurrences([1, 2, 3], 9)).toBe(0)
  })

  it('maxDepth measures nesting for arrays and objects', () => {
    expect(maxDepth([1, 2, 3])).toBe(1)
    expect(maxDepth([1, [2, [3, 4]]])).toBe(3)
    expect(maxDepth({ a: { b: { c: 1 } } })).toBe(3)
    expect(maxDepth({ a: 1, b: [2, { c: 3 }] })).toBe(3)
  })
})

describe('recursion-counting — edge cases', () => {
  it('empty containers count nothing but have depth 1', () => {
    expect(countDeep([], () => true)).toBe(0)
    expect(countDeep({}, () => true)).toBe(0)
    expect(countOccurrences([], 1)).toBe(0)
    expect(maxDepth([])).toBe(1)
    expect(maxDepth({})).toBe(1)
  })

  it('a flat (non-container) input has depth 0', () => {
    expect(maxDepth(42)).toBe(0)
    expect(maxDepth('hello')).toBe(0)
    expect(maxDepth(null)).toBe(0)
  })

  it('null is a leaf: never traversed, only counted when matched', () => {
    expect(maxDepth([null, [null]])).toBe(2)
    expect(countOccurrences([null, [null, 1]], null)).toBe(2)
    expect(countDeep([null, 1, [null]], (x) => x === null)).toBe(2)
  })

  it('countOccurrences matches NaN via SameValueZero', () => {
    expect(countOccurrences([NaN, [NaN, 0]], NaN)).toBe(2)
    // Plain === would miss these; +0/-0 collapse together.
    expect(countOccurrences([0, [-0]], 0)).toBe(2)
  })

  it('class instances (Date, Map) are leaves, not traversed', () => {
    const d = new Date()
    const m = new Map([['k', 'v']])
    expect(maxDepth([d, m])).toBe(1)
    expect(countDeep([d, m], (x) => x instanceof Date)).toBe(1)
  })
})
