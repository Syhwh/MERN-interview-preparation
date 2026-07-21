/**
 * String toolkit helpers. See README.md for the full contract.
 */

/**
 * Lowercase, spaces → single `-`, strip non-alphanumeric (unicode-aware),
 * collapse consecutive dashes, trim leading/trailing dashes.
 */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Truncate `s` to length `max` (ellipsis counts toward `max`). No cut if within `max`. */
export function truncate(
  s: string,
  max: number,
  ellipsis: string = '…',
): string {
  if (!Number.isInteger(max) || max < 0) {
    throw new RangeError('Wrong Max');
  }
  if (s.length <= max) return s;
  if (ellipsis.length >= max) return ellipsis.slice(0, max);
  return s.slice(0, max - ellipsis.length) + ellipsis;
}

/** Upper-case the first letter of each whitespace-separated word, lower-case the rest. */
export function capitalizeWords(s: string): string {
  const REGEX = /\s+/g;
  return s
    .trim()
    .split(REGEX)
    .filter((word) => word !== '')
    .map((word) => word[0]?.toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/** Number of whitespace-separated tokens. Empty/whitespace-only → 0. */
export function countWords(s: string): number {
  const REGEX = /\s+/g;
  return s.split(REGEX).filter((word) => word !== '').length;
}

/** Replace every `{{key}}` in `str` with `vars[key]`. Missing key → ''. */
export function template(str: string, vars: Record<string, unknown>): string {
  const regex = /\{\{(\w+)\}\}/g;
  return str.replace(regex, (_match, key) =>
    Object.hasOwn(vars, key) ? String(vars[key]) : '',
  );
}
