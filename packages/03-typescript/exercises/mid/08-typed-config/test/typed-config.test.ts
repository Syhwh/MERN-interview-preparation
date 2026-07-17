import { describe, expect, it } from 'vitest'
import { parseConfig } from '#ex/mid/08-typed-config'

describe('typed config — normal cases', () => {
  it('coerces every field from its raw string', () => {
    expect(parseConfig({ PORT: '8080', DEBUG: 'true', NAME: 'api' })).toEqual({
      port: 8080,
      debug: true,
      name: 'api',
    })
  })

  it('coerces DEBUG "false" to the boolean false', () => {
    expect(parseConfig({ PORT: '80', DEBUG: 'false', NAME: 'x' })).toEqual({
      port: 80,
      debug: false,
      name: 'x',
    })
  })
})

describe('typed config — edge cases', () => {
  it('applies defaults for every missing field', () => {
    expect(parseConfig({})).toEqual({ port: 3000, debug: false, name: 'app' })
  })

  it('throws on a non-numeric PORT', () => {
    expect(() => parseConfig({ PORT: 'abc' })).toThrow(/PORT/)
  })

  it('throws on a non-positive or out-of-range PORT', () => {
    expect(() => parseConfig({ PORT: '0' })).toThrow(/PORT/)
    expect(() => parseConfig({ PORT: '-1' })).toThrow(/PORT/)
    expect(() => parseConfig({ PORT: '70000' })).toThrow(/PORT/)
    expect(() => parseConfig({ PORT: '80.5' })).toThrow(/PORT/)
  })

  it('throws on a DEBUG that is neither "true" nor "false"', () => {
    expect(() => parseConfig({ DEBUG: 'yes' })).toThrow(/DEBUG/)
  })
})
