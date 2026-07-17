/**
 * Params contributed by ONE segment. `:name?` must be tested before `:name` —
 * the plain-param pattern would happily capture the trailing '?' into the name.
 */
type SegmentParams<S extends string> = S extends `:${infer Name}?`
  ? { [K in Name]?: string }
  : S extends `:${infer Name}`
    ? { [K in Name]: string }
    : {}

/**
 * Split on the FIRST '/' and recurse on the rest; every segment folds its
 * contribution into an intersection. Non-param segments contribute `{}`,
 * which is the identity for intersection.
 */
type PathParams<Path extends string> = Path extends `${infer Head}/${infer Rest}`
  ? SegmentParams<Head> & PathParams<Rest>
  : SegmentParams<Path>

/**
 * Homomorphic flatten: collapses the intersection into one object type (so
 * hovers/errors read `{ id: string; tab?: string }`) while preserving the `?`
 * modifiers of the constituents.
 */
type Simplify<T> = { [K in keyof T]: T[K] }

/**
 * '/users/:id/posts/:postId' → { id: string; postId: string }
 * '/users/:id/:tab?'         → { id: string; tab?: string }
 * '/health'                  → {} — deliberate: a no-param pattern accepts any
 * params object, and `{}` (vs the equivalent Record<never, never>) states that.
 */
export type ExtractParams<Path extends string> = Simplify<PathParams<Path>>

/** True for segments like ':id' or ':tab?'. */
function isParamSegment(segment: string): boolean {
  return segment.startsWith(':')
}

/** ':tab?' → { name: 'tab', optional: true } */
function parseParamSegment(segment: string): { name: string; optional: boolean } {
  const optional = segment.endsWith('?')
  return { name: optional ? segment.slice(1, -1) : segment.slice(1), optional }
}

export function buildPath<P extends string>(pattern: P, params: ExtractParams<P>): string {
  // ExtractParams<P> is unresolvable while P is generic; runtime access is by name.
  const values = params as Record<string, string | undefined>
  const segments: string[] = []

  for (const segment of pattern.split('/')) {
    if (!isParamSegment(segment)) {
      segments.push(segment)
      continue
    }
    const { name, optional } = parseParamSegment(segment)
    const value = values[name]
    if (value === undefined) {
      if (optional) continue // drop the whole segment — no dangling slash
      // Belt and braces: the types prevent this, unless the caller cast them away.
      throw new Error(`buildPath: missing required param ":${name}" for pattern "${pattern}"`)
    }
    segments.push(encodeURIComponent(value))
  }
  return segments.join('/')
}

/** decodeURIComponent that reports malformed input as null instead of throwing. */
function safeDecode(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}

export function matchPath<P extends string>(
  pattern: P,
  actual: string,
): ExtractParams<P> | null {
  const patternSegments = pattern.split('/')
  const actualSegments = actual.split('/')

  /**
   * Two-pointer match with bounded backtracking: an optional param first tries
   * to CONSUME a segment (greedy left-to-right, so '/a/:x?/:y?' vs '/a/b' binds
   * x), and falls back to skipping. Static segments and required params are
   * deterministic, so backtracking depth is at most the optional-param count.
   */
  const matchFrom = (
    patternIndex: number,
    actualIndex: number,
    acc: Record<string, string>,
  ): Record<string, string> | null => {
    if (patternIndex === patternSegments.length) {
      return actualIndex === actualSegments.length ? acc : null
    }
    const segment = patternSegments[patternIndex]
    if (segment === undefined) return null // unreachable: index is bounds-checked above
    const candidate = actualSegments[actualIndex] // undefined when actual is exhausted

    if (!isParamSegment(segment)) {
      return candidate === segment ? matchFrom(patternIndex + 1, actualIndex + 1, acc) : null
    }

    const { name, optional } = parseParamSegment(segment)
    // An empty segment ('/users//x') never satisfies a param.
    const value = candidate === undefined || candidate === '' ? undefined : safeDecode(candidate)

    if (value !== undefined && value !== null) {
      const consumed = matchFrom(patternIndex + 1, actualIndex + 1, {
        ...acc,
        [name]: value,
      })
      if (consumed !== null) return consumed
    }
    if (optional) {
      return matchFrom(patternIndex + 1, actualIndex, acc)
    }
    // Required param with no usable segment (missing, empty, or undecodable).
    return null
  }

  // Same story as buildPath: the conditional type is opaque for generic P, but
  // the accumulator is built to its exact runtime contract.
  return matchFrom(0, 0, {}) as ExtractParams<P> | null
}
