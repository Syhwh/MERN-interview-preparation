import { describe, expectTypeOf, it } from 'vitest'
import { LabeledTemperature, Temperature } from '#ex/mid/13-access-modifiers'

describe('access-modifiers — type-level contract', () => {
  const t = new Temperature(20)

  it('getters are public and typed number', () => {
    expectTypeOf(t.celsius).toEqualTypeOf<number>()
    expectTypeOf(t.fahrenheit).toEqualTypeOf<number>()
    expectTypeOf(t.kelvin).toEqualTypeOf<number>()
  })

  it('withDelta and fromFahrenheit are typed Temperature', () => {
    expectTypeOf(t.withDelta(1)).toEqualTypeOf<Temperature>()
    expectTypeOf(Temperature.fromFahrenheit(50)).toEqualTypeOf<Temperature>()
  })

  it('the backing celsius field is private', () => {
    // @ts-expect-error — celsiusValue is private
    t.celsiusValue
  })

  it('conversion helper is private', () => {
    // @ts-expect-error — toFahrenheit is private
    t.toFahrenheit(20)
  })

  it('roundTo is protected — not on the public surface', () => {
    // @ts-expect-error — roundTo is protected
    t.roundTo(1, 1)
  })

  it('the subclass label is protected', () => {
    const l = new LabeledTemperature(20, 'x')
    expectTypeOf(l.describe()).toEqualTypeOf<string>()
    // @ts-expect-error — label is protected
    l.label
  })
})
