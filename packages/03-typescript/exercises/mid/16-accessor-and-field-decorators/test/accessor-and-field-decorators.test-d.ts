import { describe, expectTypeOf, it } from 'vitest'
import { Settings } from '#ex/mid/16-accessor-and-field-decorators'

describe('accessor-and-field-decorators — type-level contract', () => {
  const s = new Settings()

  it('clamped accessors stay typed as number', () => {
    expectTypeOf(s.volume).toEqualTypeOf<number>()
    expectTypeOf(s.brightness).toEqualTypeOf<number>()
  })

  it('defaulted fields keep their declared types', () => {
    expectTypeOf(s.theme).toEqualTypeOf<string>()
    expectTypeOf(s.notifications).toEqualTypeOf<boolean>()
  })

  it('assigning the wrong type to a clamped accessor is rejected', () => {
    // @ts-expect-error — volume is a number
    s.volume = 'loud'
  })

  it('assigning the wrong type to a defaulted field is rejected', () => {
    // @ts-expect-error — notifications is a boolean
    s.notifications = 'yes'
  })
})
