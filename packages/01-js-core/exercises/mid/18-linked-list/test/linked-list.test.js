import { describe, expect, it } from 'vitest'
import { LinkedList } from '../src/index.js'

/** @param {Iterable<unknown>} values */
function listOf(values) {
  const list = new LinkedList()
  for (const v of values) list.push(v)
  return list
}

describe('linked-list — normal cases', () => {
  it('push appends and returns the new size', () => {
    const list = new LinkedList()
    expect(list.push(1)).toBe(1)
    expect(list.push(2)).toBe(2)
    expect(list.toArray()).toEqual([1, 2])
    expect(list.size).toBe(2)
  })

  it('unshift prepends and returns the new size', () => {
    const list = new LinkedList()
    expect(list.unshift(1)).toBe(1)
    expect(list.unshift(0)).toBe(2)
    expect(list.toArray()).toEqual([0, 1])
  })

  it('pop removes and returns the tail value', () => {
    const list = listOf([1, 2, 3])
    expect(list.pop()).toBe(3)
    expect(list.toArray()).toEqual([1, 2])
    expect(list.size).toBe(2)
  })

  it('shift removes and returns the head value', () => {
    const list = listOf([1, 2, 3])
    expect(list.shift()).toBe(1)
    expect(list.toArray()).toEqual([2, 3])
    expect(list.size).toBe(2)
  })

  it('get returns the value at an index', () => {
    const list = listOf(['a', 'b', 'c'])
    expect(list.get(0)).toBe('a')
    expect(list.get(1)).toBe('b')
    expect(list.get(2)).toBe('c')
  })

  it('reverse relinks in place and returns the list', () => {
    const list = listOf([1, 2, 3])
    const returned = list.reverse()
    expect(returned).toBe(list)
    expect(list.toArray()).toEqual([3, 2, 1])
  })

  it('is iterable via for...of and spread', () => {
    const list = listOf([1, 2, 3])
    const seen = []
    for (const v of list) seen.push(v)
    expect(seen).toEqual([1, 2, 3])
    expect([...list]).toEqual([1, 2, 3])
  })
})

describe('linked-list — edge cases', () => {
  it('pop/shift on an empty list return undefined', () => {
    const list = new LinkedList()
    expect(list.pop()).toBeUndefined()
    expect(list.shift()).toBeUndefined()
    expect(list.size).toBe(0)
  })

  it('emptying via pop then pushing lands at the real tail', () => {
    const list = listOf([1])
    expect(list.pop()).toBe(1)
    expect(list.size).toBe(0)
    expect(list.toArray()).toEqual([])
    list.push(2)
    expect(list.toArray()).toEqual([2])
    expect(list.size).toBe(1)
  })

  it('emptying via shift resets the tail so push still works', () => {
    const list = listOf([1])
    expect(list.shift()).toBe(1)
    list.push(9)
    list.push(10)
    expect(list.toArray()).toEqual([9, 10])
  })

  it('reverse handles empty and single-element lists', () => {
    expect(new LinkedList().reverse().toArray()).toEqual([])
    expect(listOf([42]).reverse().toArray()).toEqual([42])
  })

  it('reverse keeps head/tail consistent for later push/pop', () => {
    const list = listOf([1, 2, 3])
    list.reverse() // [3, 2, 1]
    list.push(0) // tail append → [3, 2, 1, 0]
    expect(list.toArray()).toEqual([3, 2, 1, 0])
    expect(list.pop()).toBe(0)
    expect(list.shift()).toBe(3)
    expect(list.toArray()).toEqual([2, 1])
  })

  it('get returns undefined for negative and out-of-range indices', () => {
    const list = listOf([1, 2])
    expect(list.get(-1)).toBeUndefined()
    expect(list.get(2)).toBeUndefined()
    expect(list.get(99)).toBeUndefined()
  })

  it('get on an empty list returns undefined', () => {
    expect(new LinkedList().get(0)).toBeUndefined()
  })
})
