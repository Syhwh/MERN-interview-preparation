import { describe, expect, it } from 'vitest'
import { getProp, hasKey, pluck } from '#ex/mid/10-keyof-and-lookup'

describe('keyof and lookup — normal cases', () => {
  it('getProp reads the value at a key', () => {
    const user = { id: 1, name: 'Ada' }
    expect(getProp(user, 'id')).toBe(1)
    expect(getProp(user, 'name')).toBe('Ada')
  })

  it('pluck collects one property from every element', () => {
    const users = [
      { id: 1, name: 'Ada' },
      { id: 2, name: 'Grace' },
    ]
    expect(pluck(users, 'name')).toEqual(['Ada', 'Grace'])
    expect(pluck(users, 'id')).toEqual([1, 2])
  })

  it('hasKey reports own-property presence', () => {
    const obj = { a: 1, b: 2 }
    expect(hasKey(obj, 'a')).toBe(true)
    expect(hasKey(obj, 'c')).toBe(false)
  })
})

describe('keyof and lookup — edge cases', () => {
  it('pluck of an empty array is an empty array', () => {
    expect(pluck([] as { id: number }[], 'id')).toEqual([])
  })

  it('hasKey is false for inherited (non-own) properties', () => {
    const obj = { a: 1 }
    expect(hasKey(obj, 'toString')).toBe(false)
    expect(hasKey(obj, 'hasOwnProperty')).toBe(false)
  })

  it('getProp reads a falsy value correctly', () => {
    expect(getProp({ count: 0 }, 'count')).toBe(0)
  })
})
