import { describe, expectTypeOf, it } from 'vitest'
import { add, firstOrNull, formatUser } from '#ex/junior/01-annotate-js'

// @ts-expect-error add accepts numbers, not numeric strings
add('2', 3)
// @ts-expect-error age must be a number
formatUser({ name: 'Ada', age: '36' })
// @ts-expect-error firstOrNull accepts number elements
firstOrNull(['1'])

describe('add is fully annotated', () => {
  it('takes two numbers', () => {
    expectTypeOf(add).parameters.toEqualTypeOf<[number, number]>()
    expectTypeOf(add).parameter(0).not.toBeAny()
    expectTypeOf(add).parameter(1).not.toBeAny()
  })

  it('returns a number, not `any`', () => {
    expectTypeOf(add).returns.toEqualTypeOf<number>()
    expectTypeOf(add).returns.not.toBeAny()
  })
})

describe('formatUser is fully annotated', () => {
  it('takes a { name: string; age: number } record', () => {
    expectTypeOf(formatUser).parameters.toEqualTypeOf<[{ name: string; age: number }]>()
    expectTypeOf(formatUser).parameter(0).not.toBeAny()
  })

  it('returns a string, not `any`', () => {
    expectTypeOf(formatUser).returns.toEqualTypeOf<string>()
    expectTypeOf(formatUser).returns.not.toBeAny()
  })
})

describe('firstOrNull is fully annotated', () => {
  it('takes an array of numbers', () => {
    expectTypeOf(firstOrNull).parameters.toEqualTypeOf<[number[]]>()
    expectTypeOf(firstOrNull).parameter(0).not.toBeAny()
  })

  it('returns number | null, not `any`', () => {
    expectTypeOf(firstOrNull).returns.toEqualTypeOf<number | null>()
    expectTypeOf(firstOrNull).returns.not.toBeAny()
  })
})
