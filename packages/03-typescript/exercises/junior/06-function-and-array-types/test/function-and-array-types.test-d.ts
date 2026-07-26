import { describe, expectTypeOf, it } from 'vitest'
import { type Comparator, minMax, sortWith, transform } from '#ex/junior/06-function-and-array-types'

// These assertions fail if a type is laundered: `Comparator<T>` widened to
// `any`, `transform` not inferring `B`, or `minMax` returning `number[]`/`any`
// instead of the exact `[number, number]` tuple.

describe('Comparator<T> is a function type alias', () => {
  it('is (a: T, b: T) => number', () => {
    expectTypeOf<Comparator<number>>().toEqualTypeOf<(a: number, b: number) => number>()
  })
})

describe('transform infers its element types', () => {
  it('maps A[] to B[], inferring B from the callback', () => {
    expectTypeOf(transform([1, 2, 3], (n) => n > 1)).toEqualTypeOf<boolean[]>()
  })

  it('carries the input element type into the callback', () => {
    expectTypeOf(transform(['a', 'b'], (s) => s.length)).toEqualTypeOf<number[]>()
  })

  it('accepts readonly arrays and tuples', () => {
    const input = [1, 2, 3] as const
    expectTypeOf(transform(input, (n) => `#${n}`)).toEqualTypeOf<string[]>()
  })
})

describe('sortWith preserves the element type', () => {
  it('returns T[]', () => {
    expectTypeOf(sortWith([1, 2, 3], (a, b) => a - b)).toEqualTypeOf<number[]>()
  })

  it('accepts a readonly tuple', () => {
    const input = ['bbb', 'a', 'cc'] as const
    expectTypeOf(sortWith(input, (a, b) => a.length - b.length)).toEqualTypeOf<
      ('bbb' | 'a' | 'cc')[]
    >()
  })
})

describe('minMax returns a fixed-length tuple', () => {
  it('is exactly [number, number], not number[]', () => {
    expectTypeOf(minMax([1, 2, 3])).toEqualTypeOf<[number, number]>()
  })

  it('accepts readonly input and exposes no third tuple element', () => {
    const result = minMax([3, 1, 2] as const)
    expectTypeOf(result).toEqualTypeOf<[number, number]>()
    // @ts-expect-error a two-element tuple has no index 2
    result[2]
  })
})
