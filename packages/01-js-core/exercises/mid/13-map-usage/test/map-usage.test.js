import { describe, expect, it } from 'vitest'
import { groupByToMap, invertMap, mergeMaps, wordFrequency } from '../src/index.js'

describe('map-usage — normal cases', () => {
  it('wordFrequency counts words case-insensitively', () => {
    const freq = wordFrequency('The cat the CAT sat')
    expect(freq).toBeInstanceOf(Map)
    expect(freq.get('the')).toBe(2)
    expect(freq.get('cat')).toBe(2)
    expect(freq.get('sat')).toBe(1)
  })

  it('wordFrequency preserves first-seen key order', () => {
    const freq = wordFrequency('banana apple banana cherry apple')
    expect([...freq.keys()]).toEqual(['banana', 'apple', 'cherry'])
  })

  it('groupByToMap groups by keyFn, preserving order', () => {
    const groups = groupByToMap([1, 2, 3, 4, 5], (n) => (n % 2 === 0 ? 'even' : 'odd'))
    expect([...groups.keys()]).toEqual(['odd', 'even'])
    expect(groups.get('odd')).toEqual([1, 3, 5])
    expect(groups.get('even')).toEqual([2, 4])
  })

  it('invertMap swaps keys and values', () => {
    const inverted = invertMap(new Map([['a', 1], ['b', 2]]))
    expect(inverted).toBeInstanceOf(Map)
    expect(inverted.get(1)).toBe('a')
    expect(inverted.get(2)).toBe('b')
  })

  it('mergeMaps combines maps with later values winning', () => {
    const merged = mergeMaps(new Map([['a', 1]]), new Map([['a', 9], ['b', 2]]))
    expect(merged.get('a')).toBe(9)
    expect(merged.get('b')).toBe(2)
    expect(merged.size).toBe(2)
  })
})

describe('map-usage — edge cases', () => {
  it('handles empty inputs', () => {
    expect(wordFrequency('').size).toBe(0)
    expect(groupByToMap([], (x) => x).size).toBe(0)
    expect(mergeMaps().size).toBe(0)
    expect(invertMap(new Map()).size).toBe(0)
  })

  it('groupByToMap supports number keys without stringifying', () => {
    const groups = groupByToMap([1.1, 1.9, 2.2, 2.8], (n) => Math.floor(n))
    expect(groups.get(1)).toEqual([1.1, 1.9])
    expect(groups.get(2)).toEqual([2.2, 2.8])
    // Number key, not the string '1'.
    expect(groups.has('1')).toBe(false)
  })

  it('groupByToMap supports object keys by identity', () => {
    const groupA = { id: 'a' }
    const groupB = { id: 'b' }
    const items = [
      { g: groupA, n: 1 },
      { g: groupB, n: 2 },
      { g: groupA, n: 3 },
    ]
    const grouped = groupByToMap(items, (item) => item.g)
    expect(grouped.get(groupA).map((i) => i.n)).toEqual([1, 3])
    expect(grouped.get(groupB).map((i) => i.n)).toEqual([2])
  })

  it('invertMap: last key wins for duplicate values', () => {
    const inverted = invertMap(new Map([['a', 1], ['b', 1], ['c', 1]]))
    expect(inverted.get(1)).toBe('c')
    expect(inverted.size).toBe(1)
  })

  it('mergeMaps keeps a colliding key in its first-seen position', () => {
    const merged = mergeMaps(
      new Map([['a', 1], ['b', 2]]),
      new Map([['a', 99]]),
    )
    expect([...merged.keys()]).toEqual(['a', 'b'])
    expect(merged.get('a')).toBe(99)
  })

  it('mergeMaps preserves number and object keys across maps', () => {
    const key = { id: 1 }
    const merged = mergeMaps(new Map([[1, 'a']]), new Map([[key, 'b']]))
    expect(merged.get(1)).toBe('a')
    expect(merged.get(key)).toBe('b')
  })
})
