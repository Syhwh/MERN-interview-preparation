import { describe, expect, it } from 'vitest'
import { head, mergeConfig, rest, swap } from '../src/index.js'

describe('swap', () => {
  it('swaps the two elements', () => {
    expect(swap([1, 2])).toEqual([2, 1])
  })
  it('works for several representative pairs', () => {
    expect(swap(['a', 'b'])).toEqual(['b', 'a'])
    expect(swap([true, false])).toEqual([false, true])
  })
  it('does not mutate the input pair', () => {
    const input = [1, 2]
    swap(input)
    expect(input).toEqual([1, 2])
  })
})

describe('mergeConfig', () => {
  it('overlays overrides on top of defaults', () => {
    expect(mergeConfig({ a: 1, b: 2 }, { b: 9 })).toEqual({ a: 1, b: 9 })
  })
  it('keeps default keys that have no override', () => {
    expect(mergeConfig({ color: 'red', size: 'm' }, { size: 'l' })).toEqual({
      color: 'red',
      size: 'l',
    })
  })
  it('adds override keys that are not in defaults', () => {
    expect(mergeConfig({ a: 1 }, { b: 2 })).toEqual({ a: 1, b: 2 })
  })
  it('lets overrides win every collision', () => {
    expect(mergeConfig({ a: 1, b: 1, c: 1 }, { a: 9, c: 9 })).toEqual({
      a: 9,
      b: 1,
      c: 9,
    })
  })
  it('does not mutate either input object', () => {
    const defaults = { a: 1 }
    const overrides = { a: 2 }
    mergeConfig(defaults, overrides)
    expect(defaults).toEqual({ a: 1 })
    expect(overrides).toEqual({ a: 2 })
  })
  it('returns a new object, not one of the inputs', () => {
    const defaults = { a: 1 }
    const result = mergeConfig(defaults, {})
    expect(result).not.toBe(defaults)
  })
})

describe('head', () => {
  it('returns the first element', () => {
    expect(head([1, 2, 3])).toBe(1)
  })
  it('returns undefined for an empty array', () => {
    expect(head([])).toBeUndefined()
  })
  it('does not mutate the input array', () => {
    const input = [1, 2, 3]
    head(input)
    expect(input).toEqual([1, 2, 3])
  })
})

describe('rest', () => {
  it('returns everything except the first element', () => {
    expect(rest([1, 2, 3])).toEqual([2, 3])
  })
  it('returns an empty array for a single-element input', () => {
    expect(rest([1])).toEqual([])
  })
  it('returns an empty array for an empty input', () => {
    expect(rest([])).toEqual([])
  })
  it('returns a new array, not the input', () => {
    const input = [1, 2, 3]
    expect(rest(input)).not.toBe(input)
  })
  it('does not mutate the input array', () => {
    const input = [1, 2, 3]
    rest(input)
    expect(input).toEqual([1, 2, 3])
  })
})
