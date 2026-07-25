/**
 * The uppercased first letter of each whitespace-separated word in `name`.
 *
 * Trimming and splitting on runs of whitespace drops empty pieces from leading, trailing,
 * or doubled spaces; taking `word[0]` of each remaining word and uppercasing yields the
 * initials. An empty (or all-whitespace) name has no words, so the result is `''`.
 */
export function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .map((word) => word[0].toUpperCase())
    .join('')
}

/**
 * A URL-friendly slug: lowercased, with runs of whitespace turned into single dashes.
 *
 * `trim` removes edge whitespace (so the slug has no leading/trailing dash), `toLowerCase`
 * normalizes case, and `replace(/\s+/g, '-')` collapses each run of spaces into one dash.
 * Punctuation is deliberately left untouched — that keeps the rule simple and predictable.
 */
export function slug(s) {
  return s.trim().toLowerCase().replace(/\s+/g, '-')
}

/**
 * `s` shortened to at most `n` characters, with an ellipsis appended when it was longer.
 *
 * When `s` is no longer than `n` it is returned unchanged. When it is longer, the first
 * `n` characters are kept and a single `…` (U+2026) is appended — so the visible content
 * is capped at `n` characters plus the one-character ellipsis marker.
 */
export function truncate(s, n) {
  if (s.length <= n) return s
  return s.slice(0, n) + '…'
}

/**
 * `s` in title case: each word's first letter uppercased, the rest lowercased.
 *
 * Splitting on single spaces preserves the word boundaries; for each word the first
 * character is uppercased and the tail is lowercased, so mixed-case input like `hELLO` is
 * normalized to `Hello`. Empty words (from an empty string) pass through untouched.
 */
export function titleCase(s) {
  return s
    .split(' ')
    .map((word) => (word.length === 0 ? word : word[0].toUpperCase() + word.slice(1).toLowerCase()))
    .join(' ')
}
