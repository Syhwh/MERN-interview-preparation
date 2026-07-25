// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Whether `a` and `b` are the same value under SameValueZero (like `===` but with
 * `NaN` equal to `NaN`; `+0` and `-0` count as the same).
 *
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
export function areSame(a, b) {
  // TODO: return true when `a` and `b` are the same value. Start from `===`, then add the
  // one case `===` gets "wrong" for this contract: NaN should equal NaN. (Hint: NaN is the
  // only value not equal to itself.)
  throw new Error('Not implemented')
}

/**
 * Whether `x` is blank: null, undefined, an empty string, or whitespace-only string.
 * False for `0` and `false` (falsy but not blank).
 *
 * @param {unknown} x
 * @returns {boolean}
 */
export function isBlank(x) {
  // TODO: true for null/undefined and for strings that are empty or only whitespace;
  // false for everything else — including the falsy-but-not-blank values 0 and false.
  throw new Error('Not implemented')
}

/**
 * Both comparisons of `a` and `b`: loose (`==`) and strict (`===`).
 *
 * @param {unknown} a
 * @param {unknown} b
 * @returns {{ loose: boolean, strict: boolean }}
 */
export function strictVsLoose(a, b) {
  // TODO: return { loose: a == b, strict: a === b } so the coercion difference is visible.
  throw new Error('Not implemented')
}
