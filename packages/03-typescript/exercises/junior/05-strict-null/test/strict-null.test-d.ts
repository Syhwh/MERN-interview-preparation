import { describe, expectTypeOf, it } from 'vitest'
import { orDefault, pluck, safeUpper } from '#ex/junior/05-strict-null'

// These assertions fail if the return is laundered with `any`, or if a `!`
// non-null assertion is used to strip the `undefined` that `pluck` must keep.

describe('signatures stay exact (no `any` widening)', () => {
  it('safeUpper is (s?: string) => string', () => {
    expectTypeOf(safeUpper).toEqualTypeOf<(s?: string) => string>()
  })

  it('safeUpper always returns string, never string | undefined', () => {
    expectTypeOf(safeUpper()).toEqualTypeOf<string>()
  })
})

describe('orDefault returns the non-nullable T', () => {
  it('collapses the union down to T', () => {
    const x: string | undefined = undefined
    expectTypeOf(orDefault(x, 'fallback')).toEqualTypeOf<string>()
  })

  it('infers T from the fallback', () => {
    expectTypeOf(orDefault(null, 0)).toEqualTypeOf<number>()
  })
})

describe('pluck honestly returns T | undefined', () => {
  it('a record read may miss, so the result includes undefined', () => {
    const scores: Record<string, number> = { a: 1 }
    expectTypeOf(pluck(scores, 'a')).toEqualTypeOf<number | undefined>()
  })

  it('requires callers to narrow before consuming the value', () => {
    const value = pluck({ a: 1 }, 'missing')
    // @ts-expect-error the key may be absent
    value.toFixed(0)
    if (value !== undefined) {
      expectTypeOf(value).toEqualTypeOf<number>()
      value.toFixed(0)
    }
  })
})
