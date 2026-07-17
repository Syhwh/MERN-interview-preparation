// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * String toolkit helpers. See README.md for the full contract.
 */

/**
 * Lowercase, spaces → single `-`, strip non-alphanumeric (unicode-aware),
 * collapse consecutive dashes, trim leading/trailing dashes.
 */
export function slugify(s: string): string {
  void s
  throw new Error('Not implemented')
}

/** Truncate `s` to length `max` (ellipsis counts toward `max`). No cut if within `max`. */
export function truncate(s: string, max: number, ellipsis: string = '…'): string {
  void s
  void max
  void ellipsis
  throw new Error('Not implemented')
}

/** Upper-case the first letter of each whitespace-separated word, lower-case the rest. */
export function capitalizeWords(s: string): string {
  void s
  throw new Error('Not implemented')
}

/** Number of whitespace-separated tokens. Empty/whitespace-only → 0. */
export function countWords(s: string): number {
  void s
  throw new Error('Not implemented')
}

/** Replace every `{{key}}` in `str` with `vars[key]`. Missing key → ''. */
export function template(str: string, vars: Record<string, unknown>): string {
  void str
  void vars
  throw new Error('Not implemented')
}
