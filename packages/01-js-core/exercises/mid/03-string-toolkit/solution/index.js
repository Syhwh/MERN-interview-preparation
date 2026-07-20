/**
 * Lowercase, spaces → single `-`, strip non-alphanumeric (unicode-aware),
 * collapse consecutive dashes, trim leading/trailing dashes.
 */
export function slugify(s) {
  return s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    // Keep unicode letters, unicode digits, and dashes; drop everything else.
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Truncate `s` to length `max` (ellipsis counts toward `max`). No cut if within `max`.
 */
export function truncate(s, max, ellipsis = '…') {
  if (!Number.isInteger(max) || max < 0) {
    throw new RangeError('max must be a non-negative integer')
  }
  if (s.length <= max) return s
  if (ellipsis.length >= max) return ellipsis.slice(0, max)
  return s.slice(0, max - ellipsis.length) + ellipsis
}

/**
 * Upper-case the first letter of each whitespace-separated word, lower-case the rest.
 */
export function capitalizeWords(s) {
  return s
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

/**
 * Number of whitespace-separated tokens. Empty/whitespace-only → 0.
 */
export function countWords(s) {
  const tokens = s.split(/\s+/).filter(Boolean)
  return tokens.length
}

/**
 * Replace every `{{key}}` in `str` with `vars[key]`. Missing key → ''.
 */
export function template(str, vars) {
  return str.replace(/\{\{(\w+)\}\}/g, (_match, key) =>
    Object.hasOwn(vars, key) ? String(vars[key]) : '',
  )
}
