import { describe, expect, expectTypeOf, it } from 'vitest'
import {
  describeShape,
  fixedApplyDiscount,
  fixedGetLength,
  fixedLabel,
  formatInput,
  getOrDefault,
  pluck,
} from '../src/index.js'

const users = (): Array<{ id: number; name: string }> => [
  { id: 1, name: 'Ada' },
  { id: 2, name: 'Grace' },
  { id: 3, name: 'Barbara' },
]

describe('read-and-fix-a-compiler-error', () => {
  it('fixedGetLength returns the length of an actual string', () => {
    expect(fixedGetLength('hello')).toBe(5)
    expect(fixedGetLength('a')).toBe(1)
    expect(fixedGetLength('')).toBe(0)
  })

  it('fixedGetLength returns 0 at the null/undefined boundary the compiler flagged', () => {
    expect(fixedGetLength(null)).toBe(0)
    expect(fixedGetLength(undefined)).toBe(0)
  })

  it('fixedApplyDiscount computes the discounted price now that percent is a number', () => {
    expect(fixedApplyDiscount(100, 10)).toBe(90)
    expect(fixedApplyDiscount(80, 25)).toBe(60)
    expect(fixedApplyDiscount(100, 0)).toBe(100)
  })

  it('fixedApplyDiscount throws a RangeError — not a silent wrong answer — for a percent outside 0..100', () => {
    expect(() => fixedApplyDiscount(100, -1)).toThrow(RangeError)
    expect(() => fixedApplyDiscount(100, 101)).toThrow(RangeError)
  })

  it('fixedLabel returns a label for every status — including the branch the compiler said was missing', () => {
    expect(fixedLabel('draft')).toBe('Draft (not visible)')
    expect(fixedLabel('published')).toBe('Published (live)')
    expect(fixedLabel('archived')).toBe('Archived (read-only)')
  })
})

describe('annotate-existing-js', () => {
  it('pluck maps each item to the value at the given key (and [] stays [])', () => {
    expect(pluck(users(), 'id')).toEqual([1, 2, 3])
    expect(pluck(users(), 'name')).toEqual(['Ada', 'Grace', 'Barbara'])
    const none: Array<{ id: number }> = []
    expect(pluck(none, 'id')).toEqual([])
  })

  it('pluck return type follows the key — number[] for ids, string[] for names (an `any` signature fails this)', () => {
    expectTypeOf(pluck(users(), 'id')).toEqualTypeOf<number[]>()
    expectTypeOf(pluck(users(), 'name')).toEqualTypeOf<string[]>()
  })

  it('pluck rejects keys that do not exist on the item type at compile time', () => {
    const mustNotCompile = () => {
      // @ts-expect-error — 'missing' is not a key of { id; name }
      pluck(users(), 'missing')
    }
    void mustNotCompile
    expect(typeof pluck).toBe('function')
  })

  it('getOrDefault returns the stored value when present — including falsy ones — and the fallback when absent', () => {
    expect(getOrDefault({ retries: 3 }, 'retries', 5)).toBe(3)
    expect(getOrDefault({ retries: 3 }, 'timeout', 5)).toBe(5)
    expect(getOrDefault({ count: 0 }, 'count', 9)).toBe(0)
    expect(getOrDefault({ prefix: '' }, 'prefix', 'x')).toBe('')
  })

  it('getOrDefault return type is the record value type, not any', () => {
    expectTypeOf(getOrDefault({ a: 1 }, 'a', 0)).toEqualTypeOf<number>()
    expectTypeOf(getOrDefault({ a: 'x' }, 'a', 'y')).toEqualTypeOf<string>()
  })
})

describe('narrow-a-union', () => {
  it('formatInput trims strings and fixes numbers to two decimals', () => {
    expect(formatInput('  hi  ')).toBe('hi')
    expect(formatInput('plain')).toBe('plain')
    expect(formatInput(3.14159)).toBe('3.14')
    expect(formatInput(0)).toBe('0.00')
  })

  it('formatInput reserves "(empty)" for null — falsy look-alikes keep their own branch', () => {
    expect(formatInput(null)).toBe('(empty)')
    expect(formatInput('')).toBe('')
  })

  it('formatInput narrows a real union — undefined and objects are compile-time errors', () => {
    const mustNotCompile = () => {
      // @ts-expect-error — undefined is not part of string | number | null
      formatInput(undefined)
      // @ts-expect-error — objects are not part of the union
      formatInput({ value: 1 })
    }
    void mustNotCompile
    expectTypeOf(formatInput).parameter(0).toEqualTypeOf<string | number | null>()
  })

  it('describeShape reports each variant using that variant\'s own fields', () => {
    expect(describeShape({ kind: 'circle', radius: 2 })).toBe('circle r=2 area=12.57')
    expect(describeShape({ kind: 'rect', width: 3, height: 4 })).toBe('rect 3x4 area=12.00')
  })

  it('describeShape only accepts well-formed variants — mixing fields across variants fails to compile', () => {
    const mustNotCompile = () => {
      // @ts-expect-error — a circle has a radius, not a width
      describeShape({ kind: 'circle', width: 3 })
      // @ts-expect-error — 'triangle' is not a variant of Shape
      describeShape({ kind: 'triangle', base: 3, height: 4 })
    }
    void mustNotCompile
    expect(typeof describeShape).toBe('function')
  })
})
