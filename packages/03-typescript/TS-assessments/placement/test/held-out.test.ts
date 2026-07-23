// Evaluator-owned suite. Excluded from the default run; runs only via
// `pnpm test:held-out` (HELD_OUT=1). Same describe names as visible.test.ts
// so per-thread verdicts line up.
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
import type { Shape } from '../src/index.js'

describe('read-and-fix-a-compiler-error', () => {
  it('fixedGetLength counts whitespace-only and long strings instead of treating them as empty', () => {
    expect(fixedGetLength('   ')).toBe(3)
    expect(fixedGetLength('x'.repeat(1000))).toBe(1000)
    expect(fixedGetLength(undefined)).toBe(0)
  })

  it('fixedApplyDiscount treats 0 and 100 as legal boundaries and rejects NaN/Infinity with a RangeError', () => {
    expect(fixedApplyDiscount(100, 100)).toBe(0)
    expect(fixedApplyDiscount(100, 0)).toBe(100)
    expect(fixedApplyDiscount(59.98, 50)).toBeCloseTo(29.99, 10)
    expect(() => fixedApplyDiscount(100, Number.NaN)).toThrow(RangeError)
    expect(() => fixedApplyDiscount(100, Number.POSITIVE_INFINITY)).toThrow(RangeError)
    expect(() => fixedApplyDiscount(100, -0.0001)).toThrow(RangeError)
  })

  it('fixedLabel covers the whole union and rejects statuses outside it at compile time', () => {
    expect(fixedLabel('archived')).toBe('Archived (read-only)')
    const mustNotCompile = () => {
      // @ts-expect-error — 'deleted' is not a member of Status
      fixedLabel('deleted')
    }
    void mustNotCompile
  })
})

describe('annotate-existing-js', () => {
  it('pluck supports a union-typed key, yielding a union element type', () => {
    const rows: Array<{ id: number; name: string }> = [{ id: 7, name: 'Lin' }]
    const pick = (key: 'id' | 'name') => pluck(rows, key)
    expectTypeOf(pick).returns.toEqualTypeOf<Array<number | string>>()
    expect(pick('id')).toEqual([7])
    expect(pick('name')).toEqual(['Lin'])
  })

  it('pluck pulls structured values out intact — same references, no copies', () => {
    const posts: Array<{ title: string; tags: string[] }> = [
      { title: 'a', tags: ['ts'] },
      { title: 'b', tags: [] },
    ]
    const tags = pluck(posts, 'tags')
    expectTypeOf(tags).toEqualTypeOf<string[][]>()
    expect(tags).toHaveLength(2)
    expect(tags[0]).toBe(posts[0]?.tags)
  })

  it('getOrDefault works for non-primitive value types without loosening to any', () => {
    const groups: Record<string, string[]> = { admins: ['ada'] }
    expectTypeOf(getOrDefault(groups, 'admins', [])).toEqualTypeOf<string[]>()
    expect(getOrDefault(groups, 'admins', [])).toEqual(['ada'])
    const fallback: string[] = []
    expect(getOrDefault(groups, 'ghosts', fallback)).toBe(fallback)
  })
})

describe('narrow-a-union', () => {
  it('formatInput distinguishes a blank string (trims to "") from null ("(empty)") and formats negatives', () => {
    expect(formatInput('   ')).toBe('')
    expect(formatInput(null)).toBe('(empty)')
    expect(formatInput(-1.5)).toBe('-1.50')
    expect(formatInput(99.999)).toBe('100.00')
  })

  it('describeShape formats degenerate and fractional shapes with two-decimal areas', () => {
    expect(describeShape({ kind: 'circle', radius: 0 })).toBe('circle r=0 area=0.00')
    expect(describeShape({ kind: 'rect', width: 1, height: 1 })).toBe('rect 1x1 area=1.00')
    expect(describeShape({ kind: 'rect', width: 0.5, height: 4 })).toBe('rect 0.5x4 area=2.00')
  })

  it('describeShape accepts exactly the two-variant union — no wider, no narrower', () => {
    expectTypeOf(describeShape).parameter(0).toEqualTypeOf<Shape>()
    const mustNotCompile = () => {
      // @ts-expect-error — a rect needs both width and height
      describeShape({ kind: 'rect', width: 3 })
    }
    void mustNotCompile
  })
})
