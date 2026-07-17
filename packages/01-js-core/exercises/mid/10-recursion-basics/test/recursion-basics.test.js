import { describe, expect, it } from 'vitest'
import { deepSum, factorial, fib, flattenTree, power } from '../src/index.js'

describe('recursion-basics — normal cases', () => {
  it('factorial computes n!', () => {
    expect(factorial(5)).toBe(120)
    expect(factorial(1)).toBe(1)
    expect(factorial(6)).toBe(720)
  })

  it('fib computes the sequence', () => {
    expect(fib(0)).toBe(0)
    expect(fib(1)).toBe(1)
    expect(fib(10)).toBe(55)
  })

  it('deepSum adds numbers across nesting', () => {
    expect(deepSum([1, [2, [3, 4]], 5])).toBe(15)
    expect(deepSum([1, [2, [3, 'x']], 4])).toBe(10)
  })

  it('flattenTree returns nodes in pre-order', () => {
    const tree = {
      id: 'a',
      children: [{ id: 'b' }, { id: 'c', children: [{ id: 'd' }] }],
    }
    expect(flattenTree(tree).map((n) => n.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('flattenTree honors a custom children key', () => {
    const tree = { id: 1, kids: [{ id: 2 }, { id: 3 }] }
    expect(flattenTree(tree, 'kids').map((n) => n.id)).toEqual([1, 2, 3])
  })

  it('power computes base ** exp', () => {
    expect(power(2, 10)).toBe(1024)
    expect(power(5, 3)).toBe(125)
  })
})

describe('recursion-basics — edge cases', () => {
  it('factorial(0) and power(base, 0) are 1', () => {
    expect(factorial(0)).toBe(1)
    expect(power(2, 0)).toBe(1)
    expect(power(0, 0)).toBe(1)
  })

  it('factorial and fib throw RangeError on negative input', () => {
    expect(() => factorial(-1)).toThrow(RangeError)
    expect(() => fib(-1)).toThrow(RangeError)
  })

  it('fib(50) is correct and fast', () => {
    const start = Date.now()
    expect(fib(50)).toBe(12586269025)
    expect(Date.now() - start).toBeLessThan(100)
  })

  it('deepSum handles empty and mixed arrays', () => {
    expect(deepSum([])).toBe(0)
    expect(deepSum([[], [[]]])).toBe(0)
    expect(deepSum([1, 'a', null, [2, undefined, [3]], true])).toBe(6)
  })

  it('deepSum skips NaN', () => {
    expect(deepSum([1, NaN, [2, NaN]])).toBe(3)
  })

  it('flattenTree handles leaves and empty children arrays', () => {
    expect(flattenTree({ id: 'solo' }).map((n) => n.id)).toEqual(['solo'])
    expect(flattenTree({ id: 'x', children: [] }).map((n) => n.id)).toEqual(['x'])
  })

  it('flattenTree returns node references, not copies', () => {
    const child = { id: 'child' }
    const tree = { id: 'root', children: [child] }
    const flat = flattenTree(tree)
    expect(flat[0]).toBe(tree)
    expect(flat[1]).toBe(child)
  })
})
