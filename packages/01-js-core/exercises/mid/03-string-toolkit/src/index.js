// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Lowercase, spaces → single `-`, strip non-alphanumeric (unicode-aware),
 * collapse consecutive dashes, trim leading/trailing dashes.
 *
 * @param {string} s
 * @returns {string}
 */
export function slugify(s) {
  throw new Error('Not implemented')
}

/**
 * Truncate `s` to length `max` (ellipsis counts toward `max`). No cut if within `max`.
 *
 * @param {string} s
 * @param {number} max
 * @param {string} [ellipsis]
 * @returns {string}
 */
export function truncate(s, max, ellipsis = '…') {
  throw new Error('Not implemented')
}

/**
 * Upper-case the first letter of each whitespace-separated word, lower-case the rest.
 *
 * @param {string} s
 * @returns {string}
 */
export function capitalizeWords(s) {
  throw new Error('Not implemented')
}

/**
 * Number of whitespace-separated tokens. Empty/whitespace-only → 0.
 *
 * @param {string} s
 * @returns {number}
 */
export function countWords(s) {
  throw new Error('Not implemented')
}

/**
 * Replace every `{{key}}` in `str` with `vars[key]`. Missing key → ''.
 *
 * @param {string} str
 * @param {Record<string, unknown>} vars
 * @returns {string}
 */
export function template(str, vars) {
  throw new Error('Not implemented')
}
