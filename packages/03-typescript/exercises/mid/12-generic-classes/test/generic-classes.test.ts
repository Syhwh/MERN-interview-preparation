import { describe, expect, it } from 'vitest'
import { Box, Result, TypedMap } from '#ex/mid/12-generic-classes'

describe('generic-classes — normal cases', () => {
  it('Box.get returns the wrapped value', () => {
    expect(new Box(42).get()).toBe(42)
  })

  it('Box.map transforms into a new Box', () => {
    const boxed = new Box(3).map((n) => n * 2).map((n) => `#${n}`)
    expect(boxed).toBeInstanceOf(Box)
    expect(boxed.get()).toBe('#6')
  })

  it('Box.map does not mutate the original box', () => {
    const original = new Box(1)
    original.map((n) => n + 100)
    expect(original.get()).toBe(1)
  })

  it('Result.ok is a success and unwraps to its value', () => {
    const r = Result.ok<number>(10)
    expect(r.isOk()).toBe(true)
    expect(r.unwrapOr(0)).toBe(10)
  })

  it('Result.err is a failure and unwraps to the fallback', () => {
    const r = Result.err<number>(new Error('boom'))
    expect(r.isOk()).toBe(false)
    expect(r.unwrapOr(99)).toBe(99)
  })

  it('Result.map transforms success values', () => {
    const r = Result.ok<number>(4).map((n) => n + 1)
    expect(r.unwrapOr(0)).toBe(5)
  })

  it('Result.map on a failure passes the error through', () => {
    const err = Result.err<number>(new Error('nope'))
    const mapped = err.map((n) => n + 1)
    expect(mapped.isOk()).toBe(false)
    expect(mapped.unwrapOr(-1)).toBe(-1)
  })

  it('isOk narrows to expose value', () => {
    const r: Result<number> = Result.ok(7)
    if (r.isOk()) {
      expect(r.value).toBe(7)
    } else {
      throw new Error('expected ok')
    }
  })

  it('TypedMap stores and retrieves values', () => {
    const m = new TypedMap<string, number>()
    m.set('a', 1).set('b', 2)
    expect(m.get('a')).toBe(1)
    expect(m.has('b')).toBe(true)
    expect(m.size).toBe(2)
  })

  it('TypedMap exposes keys/values/entries', () => {
    const m = new TypedMap<string, number>()
    m.set('a', 1).set('b', 2)
    expect(m.keys()).toEqual(['a', 'b'])
    expect(m.values()).toEqual([1, 2])
    expect(m.entries()).toEqual([
      ['a', 1],
      ['b', 2],
    ])
  })
})

describe('generic-classes — edge cases', () => {
  it('TypedMap.get returns undefined for a missing key', () => {
    const m = new TypedMap<string, number>()
    expect(m.get('missing')).toBeUndefined()
  })

  it('TypedMap.delete reports whether a key was present', () => {
    const m = new TypedMap<string, number>()
    m.set('a', 1)
    expect(m.delete('a')).toBe(true)
    expect(m.delete('a')).toBe(false)
    expect(m.size).toBe(0)
  })

  it('TypedMap.set is chainable (returns this)', () => {
    const m = new TypedMap<string, number>()
    expect(m.set('x', 1)).toBe(m)
  })

  it('Result.err carries its error value', () => {
    const cause = new Error('db down')
    const r = Result.err(cause)
    if (r.isErr()) {
      expect(r.error).toBe(cause)
    } else {
      throw new Error('expected err')
    }
  })
})
