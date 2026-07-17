import { describe, expect, it } from 'vitest'
import { ConfigError, loadConfig } from '../src/index.js'

/** A minimal env that satisfies every required variable. */
function validEnv(overrides: Record<string, string | undefined> = {}): Record<
  string,
  string | undefined
> {
  return { DATABASE_URL: 'postgres://localhost/app', ...overrides }
}

describe('normal cases', () => {
  it('applies defaults when only the required vars are present', () => {
    const config = loadConfig(validEnv())
    expect(config).toEqual({
      port: 3000,
      nodeEnv: 'development',
      logLevel: 'info',
      databaseUrl: 'postgres://localhost/app',
      featureFlag: false,
    })
  })

  it('coerces PORT to a number', () => {
    const config = loadConfig(validEnv({ PORT: '8080' }))
    expect(config.port).toBe(8080)
    expect(typeof config.port).toBe('number')
  })

  it('accepts each valid NODE_ENV and LOG_LEVEL', () => {
    for (const nodeEnv of ['development', 'production', 'test'] as const) {
      expect(loadConfig(validEnv({ NODE_ENV: nodeEnv })).nodeEnv).toBe(nodeEnv)
    }
    for (const level of ['debug', 'info', 'warn', 'error'] as const) {
      expect(loadConfig(validEnv({ LOG_LEVEL: level })).logLevel).toBe(level)
    }
  })

  it('coerces FEATURE_FLAG "true"/"false" to a boolean', () => {
    expect(loadConfig(validEnv({ FEATURE_FLAG: 'true' })).featureFlag).toBe(true)
    expect(loadConfig(validEnv({ FEATURE_FLAG: 'false' })).featureFlag).toBe(false)
  })

  it('parses a fully specified environment', () => {
    const config = loadConfig({
      PORT: '5432',
      NODE_ENV: 'production',
      LOG_LEVEL: 'warn',
      DATABASE_URL: 'postgres://db/prod',
      FEATURE_FLAG: 'true',
    })
    expect(config).toEqual({
      port: 5432,
      nodeEnv: 'production',
      logLevel: 'warn',
      databaseUrl: 'postgres://db/prod',
      featureFlag: true,
    })
  })
})

describe('edge cases', () => {
  it('throws a ConfigError when a required var is missing', () => {
    expect(() => loadConfig({})).toThrow(ConfigError)
  })

  it('reports every problem at once, not just the first', () => {
    let error: unknown
    try {
      loadConfig({ PORT: 'nope', NODE_ENV: 'staging', FEATURE_FLAG: 'yes' })
    } catch (e) {
      error = e
    }
    expect(error).toBeInstanceOf(ConfigError)
    const issues = (error as ConfigError).issues
    // DATABASE_URL missing + PORT + NODE_ENV + FEATURE_FLAG all invalid → 4 issues.
    expect(issues).toHaveLength(4)
    const joined = issues.join(' | ')
    expect(joined).toMatch(/DATABASE_URL/)
    expect(joined).toMatch(/PORT/)
    expect(joined).toMatch(/NODE_ENV/)
    expect(joined).toMatch(/FEATURE_FLAG/)
  })

  it('the ConfigError message includes the collected issues', () => {
    try {
      loadConfig({})
    } catch (e) {
      expect(e).toBeInstanceOf(ConfigError)
      expect((e as ConfigError).message).toMatch(/DATABASE_URL/)
    }
  })

  it.each([['not-a-number'], ['0'], ['70000'], ['3.5'], ['-1']])(
    'rejects an invalid PORT value %s',
    (badPort) => {
      expect(() => loadConfig(validEnv({ PORT: badPort }))).toThrow(ConfigError)
    },
  )

  it('rejects an unknown NODE_ENV', () => {
    expect(() => loadConfig(validEnv({ NODE_ENV: 'staging' }))).toThrow(ConfigError)
  })

  it('rejects an unknown LOG_LEVEL', () => {
    expect(() => loadConfig(validEnv({ LOG_LEVEL: 'verbose' }))).toThrow(ConfigError)
  })

  it('rejects a non-boolean FEATURE_FLAG', () => {
    expect(() => loadConfig(validEnv({ FEATURE_FLAG: 'yes' }))).toThrow(ConfigError)
  })

  it('rejects a blank DATABASE_URL as missing', () => {
    expect(() => loadConfig({ DATABASE_URL: '   ' })).toThrow(ConfigError)
  })

  it('treats an empty-string optional var as absent and applies the default', () => {
    const config = loadConfig(validEnv({ PORT: '', FEATURE_FLAG: '' }))
    expect(config.port).toBe(3000)
    expect(config.featureFlag).toBe(false)
  })
})
