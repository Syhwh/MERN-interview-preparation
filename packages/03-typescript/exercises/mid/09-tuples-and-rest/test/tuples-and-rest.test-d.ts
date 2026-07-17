import { describe, expectTypeOf, it } from 'vitest'
import { head, sum, tail, zip, type Head, type Tail } from '#ex/mid/09-tuples-and-rest'

describe('zip / sum / head / tail — type level', () => {
  it('zip infers a tuple-pair array', () => {
    expectTypeOf(zip([1, 2], ['a', 'b'])).toEqualTypeOf<[number, string][]>()
  })

  it('sum takes numbers and returns a number', () => {
    expectTypeOf(sum).toEqualTypeOf<(...nums: number[]) => number>()
  })

  it('head is T | undefined, tail is T[]', () => {
    expectTypeOf(head([1, 2, 3])).toEqualTypeOf<number | undefined>()
    expectTypeOf(tail(['a', 'b'])).toEqualTypeOf<string[]>()
  })
})

describe('Head / Tail — type level', () => {
  it('Head extracts the first element type', () => {
    expectTypeOf<Head<[1, 2, 3]>>().toEqualTypeOf<1>()
    expectTypeOf<Head<[string, boolean]>>().toEqualTypeOf<string>()
  })

  it('Tail drops the first element', () => {
    expectTypeOf<Tail<[1, 2, 3]>>().toEqualTypeOf<[2, 3]>()
    expectTypeOf<Tail<[string]>>().toEqualTypeOf<[]>()
  })

  it('handle the empty tuple', () => {
    expectTypeOf<Head<[]>>().toEqualTypeOf<never>()
    expectTypeOf<Tail<[]>>().toEqualTypeOf<[]>()
  })
})
