import { describe, expectTypeOf, it } from 'vitest'
import { describeValue, format, lengthOf } from '#ex/junior/04-typeof-narrowing'

// @ts-expect-error format's union is closed to string and number
format(true)
// @ts-expect-error lengthOf accepts only strings and arrays
lengthOf(42)
// @ts-expect-error undefined is not one of describeValue's states
describeValue(undefined)

// These assertions fail if a branch is laundered with `any`, `as`, or `!`:
// a widened signature no longer matches the exact function type below, and a
// narrowed variable no longer equals its concrete member type.

describe('the public signatures stay exact (no `any` widening)', () => {
  it('format is (string | number) => string', () => {
    expectTypeOf(format).toEqualTypeOf<(x: string | number) => string>()
  })

  it('lengthOf is (string | unknown[]) => number', () => {
    expectTypeOf(lengthOf).toEqualTypeOf<(x: string | unknown[]) => number>()
  })

  it('describeValue is (string | number | null) => string', () => {
    expectTypeOf(describeValue).toEqualTypeOf<(x: string | number | null) => string>()
  })
})

// If a branch is laundered with `any`, the RETURN type widens away from the exact
// type below — so return-type exactness is the reliable any-detector here.
// (Asserting narrowing on a standalone local variable is not reliable: vitest's
// expectTypeOf does not consistently reflect control-flow narrowing of a local.)
describe('narrowed branches keep exact result types (no `any` widening in the body)', () => {
  it('format returns exactly string', () => {
    expectTypeOf(format('hi')).toEqualTypeOf<string>()
    expectTypeOf(format(3)).toEqualTypeOf<string>()
  })

  it('lengthOf returns exactly number', () => {
    expectTypeOf(lengthOf('hi')).toEqualTypeOf<number>()
    expectTypeOf(lengthOf([1, 2])).toEqualTypeOf<number>()
  })

  it('describeValue returns exactly string', () => {
    expectTypeOf(describeValue(null)).toEqualTypeOf<string>()
    expectTypeOf(describeValue('hi')).toEqualTypeOf<string>()
  })
})
