import { describe, expect, it } from 'vitest'
import {
  arrayBindingFeedsReturn,
  directlyReturnedObjectSpreads,
  findFunction,
  loadSelectedImplementation,
} from '#source-policy'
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
  it('returns a fresh array when both values are equal', () => {
    const input = [1, 1]
    const result = swap(input)
    expect(result).toEqual([1, 1])
    expect(result).not.toBe(input)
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
    const overrides = {}
    const result = mergeConfig(defaults, overrides)
    expect(result).not.toBe(defaults)
    expect(result).not.toBe(overrides)
  })
})

describe('required destructuring and spread technique', () => {
  const { sourceFile } = loadSelectedImplementation(import.meta.url)

  it('swap returns the reversed values bound from pair', () => {
    expect(
      arrayBindingFeedsReturn(findFunction(sourceFile, 'swap'), 'pair', 'swap'),
      'swap must destructure pair and return those bindings in reverse order',
    ).toBe(true)
  })

  it('head returns the first binding destructured from arr', () => {
    expect(
      arrayBindingFeedsReturn(findFunction(sourceFile, 'head'), 'arr', 'head'),
      'head must return the first value bound by destructuring arr',
    ).toBe(true)
  })

  it('rest returns the rest binding destructured from arr', () => {
    expect(
      arrayBindingFeedsReturn(findFunction(sourceFile, 'rest'), 'arr', 'rest'),
      'rest must return the rest element bound from arr',
    ).toBe(true)
  })

  it('mergeConfig directly returns defaults then overrides spreads', () => {
    expect(
      directlyReturnedObjectSpreads(
        findFunction(sourceFile, 'mergeConfig'),
      ),
      'mergeConfig must return { ...defaults, ...overrides } in that order',
    ).toEqual(['defaults', 'overrides'])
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
