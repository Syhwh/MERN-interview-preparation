import { describe, expect, it } from 'vitest'
import { LabeledTemperature, Temperature } from '#ex/mid/13-access-modifiers'

describe('access-modifiers — normal cases', () => {
  it('exposes celsius through a getter', () => {
    expect(new Temperature(25).celsius).toBe(25)
  })

  it('converts to fahrenheit', () => {
    expect(new Temperature(0).fahrenheit).toBe(32)
    expect(new Temperature(100).fahrenheit).toBe(212)
    expect(new Temperature(-40).fahrenheit).toBe(-40)
  })

  it('converts to kelvin', () => {
    expect(new Temperature(0).kelvin).toBeCloseTo(273.15)
    expect(new Temperature(-273.15).kelvin).toBeCloseTo(0)
  })

  it('builds from a fahrenheit reading', () => {
    expect(Temperature.fromFahrenheit(32).celsius).toBeCloseTo(0)
    expect(Temperature.fromFahrenheit(212).celsius).toBeCloseTo(100)
  })

  it('LabeledTemperature.describe formats via the protected helper', () => {
    const oven = new LabeledTemperature(220.04, 'Oven')
    expect(oven.describe()).toBe('Oven: 220°C')
  })
})

describe('access-modifiers — edge cases', () => {
  it('withDelta returns a new instance and leaves the original unchanged', () => {
    const base = new Temperature(20)
    const warmer = base.withDelta(5)
    expect(warmer).not.toBe(base)
    expect(warmer.celsius).toBe(25)
    expect(base.celsius).toBe(20) // immutable
  })

  it('withDelta can chain', () => {
    const t = new Temperature(0).withDelta(10).withDelta(-4)
    expect(t.celsius).toBe(6)
  })

  it('describe rounds to one decimal place', () => {
    expect(new LabeledTemperature(19.96, 'Room').describe()).toBe('Room: 20°C')
    expect(new LabeledTemperature(19.94, 'Room').describe()).toBe('Room: 19.9°C')
  })

  it('a LabeledTemperature is still a Temperature', () => {
    const t = new LabeledTemperature(100, 'Boil')
    expect(t).toBeInstanceOf(Temperature)
    expect(t.fahrenheit).toBe(212)
  })
})
