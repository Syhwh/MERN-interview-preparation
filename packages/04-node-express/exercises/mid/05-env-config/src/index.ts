export type NodeEnv = 'development' | 'production' | 'test'
export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

/** The fully-typed, validated application configuration. */
export interface AppConfig {
  port: number
  nodeEnv: NodeEnv
  logLevel: LogLevel
  databaseUrl: string
  featureFlag: boolean
}

/**
 * Thrown when configuration is invalid. `issues` lists every problem found in a
 * single pass, so the caller sees all of them at once — not one per run.
 */
export class ConfigError extends Error {
  readonly issues: readonly string[]

  constructor(issues: readonly string[]) {
    super(`Invalid configuration:\n${issues.map((i) => `  - ${i}`).join('\n')}`)
    this.name = 'ConfigError'
    this.issues = issues
  }
}

/**
 * Parse and validate raw environment variables into a typed `AppConfig`.
 * Applies defaults, coerces types, and collects ALL problems into a single
 * `ConfigError`. See README.md for the full contract.
 */
export function loadConfig(_env: Record<string, string | undefined>): AppConfig {
  throw new Error('Not implemented')
}
