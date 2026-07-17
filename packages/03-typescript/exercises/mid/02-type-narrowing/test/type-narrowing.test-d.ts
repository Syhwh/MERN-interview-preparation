import { describe, expectTypeOf, it } from 'vitest'
import { assertNever, isDefined, isNumber, isString } from '#ex/mid/02-type-narrowing'

describe('guards narrow inside the truthy branch', () => {
  it('isString narrows unknown to string', () => {
    const x: unknown = 'hi'
    if (isString(x)) {
      expectTypeOf(x).toEqualTypeOf<string>()
    }
  })

  it('isNumber narrows unknown to number', () => {
    const x: unknown = 1
    if (isNumber(x)) {
      expectTypeOf(x).toEqualTypeOf<number>()
    }
  })

  it('isDefined strips null and undefined', () => {
    const x: string | null | undefined = 'a'
    if (isDefined(x)) {
      expectTypeOf(x).toEqualTypeOf<string>()
    }
  })
})

describe('assertNever enforces exhaustiveness', () => {
  type Color = 'red' | 'green' | 'blue'

  it('compiles when every case is handled', () => {
    const handle = (c: Color): string => {
      switch (c) {
        case 'red':
          return 'r'
        case 'green':
          return 'g'
        case 'blue':
          return 'b'
        default:
          return assertNever(c)
      }
    }
    expectTypeOf(handle).returns.toEqualTypeOf<string>()
  })

  it('rejects a non-exhaustive switch', () => {
    const handle = (c: Color): string => {
      switch (c) {
        case 'red':
          return 'r'
        case 'green':
          return 'g'
        default:
          // @ts-expect-error — 'blue' is still possible here, so c is not never
          return assertNever(c)
      }
    }
    return handle
  })
})
