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
})

describe('sortWith preserves the element type', () => {
  it('returns T[]', () => {
    expectTypeOf(sortWith([1, 2, 3], (a, b) => a - b)).toEqualTypeOf<number[]>()
  })
})

describe('minMax returns a fixed-length tuple', () => {
  it('is exactly [number, number], not number[]', () => {
    expectTypeOf(minMax([1, 2, 3])).toEqualTypeOf<[number, number]>()
  })
})
