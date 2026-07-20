import { describe, expect, it } from 'vitest'
import { deepFreeze } from '#test-helpers'
import { LinkedList } from '../src/index.js'

/** @param {Iterable<unknown>} values */
function listOf(values) {
  const list = new LinkedList()
  for (const v of values) list.push(v)
  return list
}

describe('linked-list — correctness', () => {
  it('push appends and returns the new size', () => {
    const list = new LinkedList()
    expect(list.push(1)).toBe(1)
    expect(list.push(2)).toBe(2)
    expect(list.push(3)).toBe(3)
    expect(list.toArray()).toEqual([1, 2, 3])
    expect(list.size).toBe(3)
  })

  it('unshift prepends and returns the new size', () => {
    const list = new LinkedList()
    expect(list.unshift(1)).toBe(1)
    expect(list.unshift(0)).toBe(2)
    expect(list.unshift(-1)).toBe(3)
    expect(list.toArray()).toEqual([-1, 0, 1])
  })

  it('pop removes and returns the tail value across several removals', () => {
    const list = listOf([1, 2, 3])
    expect(list.pop()).toBe(3)
    expect(list.pop()).toBe(2)
    expect(list.toArray()).toEqual([1])
    expect(list.size).toBe(1)
  })

  it('shift removes and returns the head value across several removals', () => {
    const list = listOf([1, 2, 3])
    expect(list.shift()).toBe(1)
    expect(list.shift()).toBe(2)
    expect(list.toArray()).toEqual([3])
    expect(list.size).toBe(1)
  })

  it('get returns the value at each index', () => {
    const list = listOf(['a', 'b', 'c'])
    expect(list.get(0)).toBe('a')
    expect(list.get(1)).toBe('b')
    expect(list.get(2)).toBe('c')
  })

  it('mixed push/unshift/pop/shift keeps head, tail and size consistent', () => {
    const list = new LinkedList()
    list.push(1) // [1]
    list.push(2) // [1, 2]
    list.unshift(0) // [0, 1, 2]
    expect(list.toArray()).toEqual([0, 1, 2])
    expect(list.pop()).toBe(2) // [0, 1]
    expect(list.shift()).toBe(0) // [1]
    list.push(9) // [1, 9]
    expect(list.toArray()).toEqual([1, 9])
    expect(list.size).toBe(2)
  })
})

describe('linked-list — reverse', () => {
  it('relinks in place and returns the list (chainable)', () => {
    const list = listOf([1, 2, 3])
    const returned = list.reverse()
    expect(returned).toBe(list)
    expect(list.toArray()).toEqual([3, 2, 1])
  })

  it('handles empty and single-element lists', () => {
    expect(new LinkedList().reverse().toArray()).toEqual([])
    expect(listOf([42]).reverse().toArray()).toEqual([42])
  })

  it('swaps head AND tail so later push/pop/shift stay consistent', () => {
    const list = listOf([1, 2, 3])
    list.reverse() // [3, 2, 1]
    list.push(0) // tail append → [3, 2, 1, 0]
    expect(list.toArray()).toEqual([3, 2, 1, 0])
    expect(list.pop()).toBe(0) // tail removal
    expect(list.shift()).toBe(3) // head removal
    expect(list.toArray()).toEqual([2, 1])
  })

  it('is its own inverse when applied twice', () => {
    const list = listOf([1, 2, 3, 4])
    list.reverse().reverse()
    expect(list.toArray()).toEqual([1, 2, 3, 4])
  })
})

describe('linked-list — iteration protocol', () => {
  it('is iterable via for...of, spread, and Array.from', () => {
    const list = listOf([1, 2, 3])
    const seen = []
    for (const v of list) seen.push(v)
    expect(seen).toEqual([1, 2, 3])
    expect([...list]).toEqual([1, 2, 3])
    expect(Array.from(list)).toEqual([1, 2, 3])
  })

  it('yields head-to-tail and is independently re-iterable', () => {
    const list = listOf(['x', 'y'])
    // Two independent iterations must both start from the head.
    expect([...list]).toEqual(['x', 'y'])
    expect([...list]).toEqual(['x', 'y'])
  })

  it('toArray reflects the same order as iteration after a reverse', () => {
    const list = listOf([1, 2, 3])
    list.reverse()
    expect(list.toArray()).toEqual([...list])
    expect(list.toArray()).toEqual([3, 2, 1])
  })
})

describe('linked-list — empty & boundary operations', () => {
  it('pop/shift on an empty list return undefined and keep size at 0', () => {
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

  it('get on an empty list returns undefined', () => {
    expect(new LinkedList().get(0)).toBeUndefined()
  })
})

describe('linked-list — defined behavior for tricky inputs', () => {
  it('stores any value type, including undefined, null, NaN and objects', () => {
    const obj = { id: 1 }
    const list = listOf([undefined, null, Number.NaN, obj])
    expect(list.size).toBe(4)
    expect(list.get(0)).toBeUndefined()
    expect(list.get(1)).toBeNull()
    expect(list.get(2)).toBeNaN()
    expect(list.get(3)).toBe(obj) // stored by reference, not cloned
  })

  it('a stored undefined is popped back out (size, not the value, signals emptiness)', () => {
    const list = new LinkedList()
    list.push(undefined)
    expect(list.size).toBe(1)
    expect(list.pop()).toBeUndefined()
    expect(list.size).toBe(0)
  })

  it('get returns undefined for negative, out-of-range, and non-integer indices', () => {
    const list = listOf([1, 2])
    expect(list.get(-1)).toBeUndefined()
    expect(list.get(2)).toBeUndefined()
    expect(list.get(99)).toBeUndefined()
    expect(list.get(1.5)).toBeUndefined()
    expect(list.get(Number.NaN)).toBeUndefined()
  })
})

describe('linked-list — purity of stored values', () => {
  it('does not mutate or clone the values it stores', () => {
    const a = deepFreeze({ tag: 'a' })
    const b = deepFreeze({ tag: 'b' })
    const list = listOf([a, b])
    // Frozen values survive traversal and reversal untouched, by reference.
    expect(list.toArray()).toEqual([a, b])
    list.reverse()
    const out = list.toArray()
    expect(out[0]).toBe(b)
    expect(out[1]).toBe(a)
  })
})

describe('linked-list — scale & robustness', () => {
  const N = 100_000

  it('handles a large list without stack overflow (iterative reverse & iteration)', () => {
    const list = new LinkedList()
    for (let i = 0; i < N; i++) list.push(i)
    expect(list.size).toBe(N)
    expect(list.get(0)).toBe(0)
    expect(list.get(N - 1)).toBe(N - 1)

    // A recursive reverse or recursive iterator would blow the stack at this depth.
    expect(() => list.reverse()).not.toThrow()
    expect(list.get(0)).toBe(N - 1)
    expect(list.get(N - 1)).toBe(0)

    let count = 0
    let first
    for (const v of list) {
      if (count === 0) first = v
      count++
    }
    expect(count).toBe(N)
    expect(first).toBe(N - 1)
  })
})
