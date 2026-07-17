/**
 * Parses a route pattern into its params object type:
 *   '/users/:id/posts/:postId' → { id: string; postId: string }
 *   '/users/:id/:tab?'         → { id: string; tab?: string }
 *   '/health'                  → {} (no params — deliberate, see README)
 */
export type ExtractParams<Path extends string> = never // TODO: implement

/**
 * Substitute params into the pattern. Values are URL-encoded; optional-param
 * segments are dropped when absent; a missing required param throws.
 */
export function buildPath<P extends string>(pattern: P, params: ExtractParams<P>): string {
  throw new Error('Not implemented')
}

/**
 * Parse `actual` against the pattern. Returns decoded, typed params — or null
 * on any mismatch. Must not throw on hostile input.
 */
export function matchPath<P extends string>(
  pattern: P,
  actual: string,
): ExtractParams<P> | null {
  throw new Error('Not implemented')
}
