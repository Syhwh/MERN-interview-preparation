import { describe, expectTypeOf, it } from 'vitest'
import {
  Calculator,
  type CallRecord,
  instrumentation,
  type MeasureRecord,
} from '#ex/mid/14-method-decorators'

describe('method-decorators — type-level contract', () => {
  const calc = new Calculator()

  it('decorators preserve the method signatures', () => {
    expectTypeOf(calc.add).toEqualTypeOf<(a: number, b: number) => number>()
    expectTypeOf(calc.multiply).toEqualTypeOf<(a: number, b: number) => number>()
    expectTypeOf(calc.square).toEqualTypeOf<(n: number) => number>()
  })

  it('decorated calls keep their return types', () => {
    expectTypeOf(calc.add(1, 2)).toEqualTypeOf<number>()
    expectTypeOf(calc.square(3)).toEqualTypeOf<number>()
  })

  it('the instrumentation sink is typed', () => {
    expectTypeOf(instrumentation.calls).toEqualTypeOf<CallRecord[]>()
    expectTypeOf(instrumentation.measures).toEqualTypeOf<MeasureRecord[]>()
  })
})
