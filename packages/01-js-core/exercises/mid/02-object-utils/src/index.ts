// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Object utility helpers. See README.md for the full contract.
 */

/** A new object with only the own entries whose key is in `keys`. Missing keys skipped. */
export function pick<T extends Record<string, unknown>>(
  obj: T,
  keys: string[],
): Partial<T> {
  void obj
  void keys
  throw new Error('Not implemented')
}

/** A new object with every own entry except those whose key is in `keys`. */
export function omit<T extends Record<string, unknown>>(
  obj: T,
  keys: string[],
): Partial<T> {
  void obj
  void keys
  throw new Error('Not implemented')
}

/** A new object combining all inputs left-to-right; later wins. Nullish args ignored. */
export function shallowMerge(
  ...objs: (Record<string, unknown> | null | undefined)[]
): Record<string, unknown> {
  void objs
  throw new Error('Not implemented')
}

/** Reads a dotted `path`. Any missing or nullish segment → `fallback`. */
export function getPath(obj: unknown, path: string, fallback?: unknown): unknown {
  void obj
  void path
  void fallback
  throw new Error('Not implemented')
}

/** A new object with the same keys, each value replaced by `fn(value, key)`. */
export function mapValues<T extends Record<string, unknown>>(
  obj: T,
  fn: (value: T[keyof T], key: string) => unknown,
): Record<string, unknown> {
  void obj
  void fn
  throw new Error('Not implemented')
}
