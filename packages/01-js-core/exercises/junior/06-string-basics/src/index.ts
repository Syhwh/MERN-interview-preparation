// @unsolved — delete this line to solve this exercise in TypeScript

/** The uppercased first letter of each whitespace-separated word in `name`. */
export function initials(name: string): string {
  // TODO: split `name` into words, take the first character of each, uppercase it, and
  // join them. Mind extra/edge whitespace and the empty-string case (result: '').
  throw new Error('Not implemented')
}

/** A URL-friendly slug: lowercased, with runs of whitespace turned into single dashes. */
export function slug(s: string): string {
  // TODO: trim edge whitespace, lowercase, then replace each run of whitespace with a
  // single dash. Leave punctuation as-is.
  throw new Error('Not implemented')
}

/** `s` shortened to at most `n` characters, with an ellipsis appended when it was longer. */
export function truncate(s: string, n: number): string {
  // TODO: if `s` is longer than `n`, return its first `n` characters followed by '…'
  // (a single ellipsis character). Otherwise return `s` unchanged.
  throw new Error('Not implemented')
}

/** `s` in title case: each word's first letter uppercased, the rest lowercased. */
export function titleCase(s: string): string {
  // TODO: for each space-separated word, uppercase the first character and lowercase the
  // rest, then re-join with spaces.
  throw new Error('Not implemented')
}
