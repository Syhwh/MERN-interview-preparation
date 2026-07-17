/**
 * The validated, fully-typed application config produced from raw string input.
 */
export interface AppConfig {
  port: number
  debug: boolean
  name: string
}

/** Coerce PORT to a positive 16-bit integer; default 3000; throw on anything else. */
function parsePort(value: string | undefined): number {
  if (value === undefined) return 3000
  const port = Number(value)
  if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
    throw new Error(`Invalid PORT: ${JSON.stringify(value)}`)
  }
  return port
}

/** Coerce DEBUG to a boolean; default false; throw on anything but "true"/"false". */
function parseDebug(value: string | undefined): boolean {
  if (value === undefined) return false
  if (value === 'true') return true
  if (value === 'false') return false
  throw new Error(`Invalid DEBUG: ${JSON.stringify(value)}`)
}

/**
 * Turn a bag of raw string env-style values into a typed `AppConfig`. Each field is
 * coerced by a dedicated helper that owns its default and its validation, so the top
 * level reads as a plain assembly. Invalid input throws at this boundary rather than
 * flowing an unusable value into the rest of the app.
 */
export function parseConfig(raw: Record<string, string | undefined>): AppConfig {
  return {
    port: parsePort(raw.PORT),
    debug: parseDebug(raw.DEBUG),
    name: raw.NAME ?? 'app',
  }
}
