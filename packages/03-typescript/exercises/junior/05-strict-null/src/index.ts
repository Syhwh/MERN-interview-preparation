/**
 * Upper-case a string that might not be there.
 *
 * TODO: `s` is optional, so its type is `string | undefined`. Use optional
 * chaining (`s?.toUpperCase()`) and the nullish default (`?? ''`) to return the
 * upper-cased string, or `''` when `s` is absent. No `!` — let `?.`/`??` handle
 * the missing case.
 */
export function safeUpper(s?: string): string {
  throw new Error('Not implemented')
}

/**
 * Return `x`, or `fallback` when `x` is `null`/`undefined`.
 *
 * TODO: use the nullish-coalescing operator (`x ?? fallback`). Note it defaults
 * ONLY on `null`/`undefined`, so a present `0`, `''`, or `false` must be kept —
 * do not use `||`, which would replace those too.
 */
export function orDefault<T>(x: T | null | undefined, fallback: T): T {
  throw new Error('Not implemented')
}

/**
 * Read `key` from a string-keyed record.
 *
 * TODO: return `obj[key]`. Under `noUncheckedIndexedAccess` that read is
 * `T | undefined` (the key may be missing), which is exactly the return type —
 * propagate it. Do NOT use `obj[key]!` to force away the `undefined`.
 */
export function pluck<T>(obj: Record<string, T>, key: string): T | undefined {
  throw new Error('Not implemented')
}
