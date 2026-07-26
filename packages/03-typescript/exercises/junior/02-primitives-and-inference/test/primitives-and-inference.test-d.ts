import { describe, expectTypeOf, it } from 'vitest'
import { asConst, describe as describeFn, pluralize } from '#ex/junior/02-primitives-and-inference'

describe('asConst preserves literal types', () => {
  it('keeps a string literal as its literal type, not widened string', () => {
    expectTypeOf(asConst('dark')).toEqualTypeOf<'dark'>()
    expectTypeOf(asConst('dark')).not.toBeAny()
  })

  it('keeps number and boolean literals', () => {
    expectTypeOf(asConst(42)).toEqualTypeOf<42>()
    expectTypeOf(asConst(true)).toEqualTypeOf<true>()
  })

  it('keeps object properties narrow and readonly', () => {
    expectTypeOf(
      asConst({ mode: 'dark', retries: 3 }),
    ).toEqualTypeOf<{ readonly mode: 'dark'; readonly retries: 3 }>()
  })

  it('infers an array literal as a readonly tuple', () => {
    expectTypeOf(asConst(['dark', 1])).toEqualTypeOf<readonly ['dark', 1]>()
  })
})

describe('describe takes the primitive union', () => {
  it('accepts string | number | boolean and returns string', () => {
    expectTypeOf(describeFn).parameters.toEqualTypeOf<[string | number | boolean]>()
    expectTypeOf(describeFn).parameter(0).not.toBeAny()
    expectTypeOf(describeFn).returns.toEqualTypeOf<string>()
  })
})

describe('pluralize picks the right primitives', () => {
  it('takes a string and a number, returns string', () => {
    expectTypeOf(pluralize).parameters.toEqualTypeOf<[string, number]>()
    expectTypeOf(pluralize).parameter(0).not.toBeAny()
    expectTypeOf(pluralize).parameter(1).not.toBeAny()
    expectTypeOf(pluralize).returns.toEqualTypeOf<string>()
  })
})
