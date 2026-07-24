/**
 * Upper-case a string that might not be there. `s` is optional, so its type is
 * `string | undefined`. Optional chaining (`?.`) short-circuits to `undefined`
 * when `s` is absent, and `?? ''` supplies the empty-string default.
 */
export function safeUpper(s?: string): string {
  return s?.toUpperCase() ?? ''
}

/**
 * Return `x` unless it is `null`/`undefined`, in which case return `fallback`.
 * `??` substitutes *only* on nullish values, so a falsy-but-present `x` (like
 * `0`, `''`, or `false`) is kept.
 */
export function orDefault<T>(x: T | null | undefined, fallback: T): T {
  return x ?? fallback
}

/**
 * Read `key` from a string-keyed record. Indexing under
 * `noUncheckedIndexedAccess` yields `T | undefined` — the key may be missing —
 * so we return that type honestly instead of asserting the value is present.
 */
export function pluck<T>(obj: Record<string, T>, key: string): T | undefined {
  return obj[key]
}
