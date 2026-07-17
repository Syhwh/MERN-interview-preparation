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

const NODE_ENVS: readonly NodeEnv[] = ['development', 'production', 'test']
const LOG_LEVELS: readonly LogLevel[] = ['debug', 'info', 'warn', 'error']

function oneOf<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value)
}

/**
 * Parse and validate raw environment variables into a typed `AppConfig`.
 *
 * Strategy: gather every problem into `issues` and throw once at the end, so a
 * misconfigured deploy surfaces all failures in a single run instead of
 * fix-one-rerun-repeat.
 */
export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  const issues: string[] = []

  // PORT — optional, default 3000, must be a valid TCP port when provided.
  let port = 3000
  const rawPort = env.PORT
  if (rawPort !== undefined && rawPort !== '') {
    const n = Number(rawPort)
    if (!Number.isInteger(n) || n < 1 || n > 65535) {
      issues.push(`PORT must be an integer between 1 and 65535 (got "${rawPort}")`)
    } else {
      port = n
    }
  }

  // NODE_ENV — optional, default 'development', must be a known environment.
  const rawNodeEnv = env.NODE_ENV ?? 'development'
  if (!oneOf(NODE_ENVS, rawNodeEnv)) {
    issues.push(`NODE_ENV must be one of ${NODE_ENVS.join(', ')} (got "${rawNodeEnv}")`)
  }

  // LOG_LEVEL — optional, default 'info', must be a known level.
  const rawLogLevel = env.LOG_LEVEL ?? 'info'
  if (!oneOf(LOG_LEVELS, rawLogLevel)) {
    issues.push(`LOG_LEVEL must be one of ${LOG_LEVELS.join(', ')} (got "${rawLogLevel}")`)
  }

  // DATABASE_URL — required, must be present and non-empty.
  const rawDatabaseUrl = env.DATABASE_URL
  if (rawDatabaseUrl === undefined || rawDatabaseUrl.trim() === '') {
    issues.push('DATABASE_URL is required')
  }

  // FEATURE_FLAG — optional, default false, must be exactly 'true' or 'false'.
  let featureFlag = false
  const rawFlag = env.FEATURE_FLAG
  if (rawFlag !== undefined && rawFlag !== '') {
    if (rawFlag === 'true') featureFlag = true
    else if (rawFlag === 'false') featureFlag = false
    else issues.push(`FEATURE_FLAG must be "true" or "false" (got "${rawFlag}")`)
  }

  if (issues.length > 0) throw new ConfigError(issues)

  // Every value below is validated above, so the narrowing casts are sound:
  // the `issues` guard guarantees each raw value passed its check.
  return {
    port,
    nodeEnv: rawNodeEnv as NodeEnv,
    logLevel: rawLogLevel as LogLevel,
    databaseUrl: rawDatabaseUrl as string,
    featureFlag,
  }
}
