import { describe, expectTypeOf, it } from 'vitest'
import { parseInput, type Callback, type EventHandler } from '#ex/mid/04-function-types'

describe('Callback<T>', () => {
  it('is a node-style (err, value?) function', () => {
    expectTypeOf<Callback<number>>().toEqualTypeOf<(err: Error | null, value?: number) => void>()
  })

  it('accepts an error-only call and a success call', () => {
    const cb: Callback<string> = () => {}
    expectTypeOf(cb).parameter(0).toEqualTypeOf<Error | null>()
    expectTypeOf(cb).parameter(1).toEqualTypeOf<string | undefined>()
  })
})

describe('EventHandler<T>', () => {
  it('receives one event payload and returns void', () => {
    expectTypeOf<EventHandler<{ x: number }>>().toEqualTypeOf<(event: { x: number }) => void>()
  })
})

describe('parseInput overloads', () => {
  it('returns a Date for both a string and a number', () => {
    expectTypeOf(parseInput('2020-01-01')).toEqualTypeOf<Date>()
    expectTypeOf(parseInput(1_600_000_000_000)).toEqualTypeOf<Date>()
  })

  it('rejects argument types outside the overload set', () => {
    // @ts-expect-error — boolean is not a valid parseInput input
    parseInput(true)
    // @ts-expect-error — parseInput takes exactly one argument
    parseInput('2020', 'extra')
  })
})
