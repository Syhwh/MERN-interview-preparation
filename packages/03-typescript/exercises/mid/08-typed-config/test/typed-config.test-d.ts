import { describe, expectTypeOf, it } from 'vitest'
import { parseConfig, type AppConfig } from '#ex/mid/08-typed-config'

describe('parseConfig — type level', () => {
  it('returns a fully-typed AppConfig', () => {
    expectTypeOf(parseConfig({})).toEqualTypeOf<AppConfig>()
  })

  it('produces the concrete field types, not string', () => {
    const config = parseConfig({ PORT: '80' })
    expectTypeOf(config.port).toEqualTypeOf<number>()
    expectTypeOf(config.debug).toEqualTypeOf<boolean>()
    expectTypeOf(config.name).toEqualTypeOf<string>()
  })

  it('accepts a raw record whose values may be undefined', () => {
    const raw: Record<string, string | undefined> = { PORT: undefined }
    expectTypeOf(parseConfig(raw)).toEqualTypeOf<AppConfig>()
  })
})
