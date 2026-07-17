/**
 * The validated, fully-typed application config produced from raw string input.
 */
export interface AppConfig {
  port: number
  debug: boolean
  name: string
}

/**
 * Turn a bag of raw string env-style values into a typed `AppConfig`: coerce `PORT`
 * to a number and `DEBUG` to a boolean, default missing fields, and throw on any value
 * that can't be coerced. See README.md for the exact rules.
 */
export function parseConfig(raw: Record<string, string | undefined>): AppConfig {
  throw new Error('Not implemented')
}
