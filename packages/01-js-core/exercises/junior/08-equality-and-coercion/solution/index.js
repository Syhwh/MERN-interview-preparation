/**
 * Whether `a` and `b` are the same value under **SameValueZero** — the equality the
 * language uses inside `Array.prototype.includes`, `Map`, and `Set`.
 *
 * It behaves like `===` with one fix: `NaN` counts as the same value as `NaN`. `a === b`
 * covers every ordinary case (and treats `+0` and `-0` as equal); the `a !== a && b !== b`
 * clause is `true` only when both are `NaN` (the one value not equal to itself), catching
 * the case `===` misses.
 */
export function areSame(a, b) {
  return a === b || (a !== a && b !== b)
}

/**
 * Whether `x` is "blank": `null`, `undefined`, an empty string, or a string that is only
 * whitespace. Notably `false` for `0` and `false`, which are falsy but not blank.
 *
 * `x == null` is the idiomatic single check for both `null` and `undefined`. For strings,
 * `x.trim() === ''` treats `'   '` as blank. Everything else — numbers, booleans, objects —
 * is not blank, so `0` and `false` correctly return `false` even though they are falsy.
 */
export function isBlank(x) {
  if (x == null) return true
  if (typeof x === 'string') return x.trim() === ''
  return false
}

/**
 * Both comparisons of `a` and `b` side by side: loose (`==`, with coercion) and strict
 * (`===`, no coercion). Useful for *seeing* where the two disagree.
 *
 * `==` coerces operands to a common type before comparing (so `1 == '1'` is `true`);
 * `===` requires the same type and value (so `1 === '1'` is `false`). Returning both makes
 * the coercion visible instead of hidden.
 */
export function strictVsLoose(a, b) {
  return { loose: a == b, strict: a === b }
}
