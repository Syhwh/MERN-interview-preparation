import { describe, expect, it } from 'vitest'
import { countBy, safeGet } from '#ex/mid/07-index-signatures'

describe('index signatures — normal cases', () => {
  it('countBy tallies items by the computed key', () => {
    const counts = countBy(['a', 'bb', 'c', 'dd', 'e'], (s) => String(s.length))
    expect(counts).toEqual({ '1': 3, '2': 2 })
  })

  it('countBy groups words by their first letter', () => {
    const counts = countBy(['apple', 'avocado', 'banana'], (w) => w[0] ?? '')
    expect(counts).toEqual({ a: 2, b: 1 })
  })

  it('safeGet returns the value for a present key', () => {
    expect(safeGet({ a: 1, b: 2 }, 'a')).toBe(1)
  })
})

describe('index signatures — edge cases', () => {
  it('countBy of an empty list is an empty object', () => {
    expect(countBy([], () => 'k')).toEqual({})
  })

  it('safeGet returns undefined for a missing key', () => {
    expect(safeGet({ a: 1 }, 'missing')).toBeUndefined()
  })

  it('safeGet returns a stored value even when it is falsy', () => {
    expect(safeGet({ a: 0 }, 'a')).toBe(0)
  })
})
