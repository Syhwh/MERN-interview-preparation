import { describe, expect, it } from 'vitest'
import { first, identity, last, Stack } from '#ex/mid/01-basic-generics'

describe('basic generics — normal cases', () => {
  it('identity returns its argument unchanged', () => {
    expect(identity(42)).toBe(42)
    const obj = { a: 1 }
    expect(identity(obj)).toBe(obj)
  })

  it('first returns the first element', () => {
    expect(first([10, 20, 30])).toBe(10)
  })

  it('last returns the last element', () => {
    expect(last([10, 20, 30])).toBe(30)
  })

  it('Stack pushes, peeks, pops, and reports size in LIFO order', () => {
    const s = new Stack<number>()
    s.push(1)
    s.push(2)
    expect(s.size()).toBe(2)
    expect(s.peek()).toBe(2)
    expect(s.pop()).toBe(2)
    expect(s.pop()).toBe(1)
    expect(s.size()).toBe(0)
  })
})

describe('basic generics — edge cases', () => {
  it('first returns undefined for an empty array', () => {
    expect(first([])).toBeUndefined()
  })

  it('last returns undefined for an empty array', () => {
    expect(last([])).toBeUndefined()
  })

  it('peek does not remove the top element', () => {
    const s = new Stack<string>()
    s.push('a')
    expect(s.peek()).toBe('a')
    expect(s.peek()).toBe('a')
    expect(s.size()).toBe(1)
  })

  it('pop and peek return undefined on an empty stack', () => {
    const s = new Stack<number>()
    expect(s.pop()).toBeUndefined()
    expect(s.peek()).toBeUndefined()
    expect(s.size()).toBe(0)
  })

  it('independent stacks keep separate state', () => {
    const a = new Stack<number>()
    const b = new Stack<number>()
    a.push(1)
    expect(a.size()).toBe(1)
    expect(b.size()).toBe(0)
  })
})
