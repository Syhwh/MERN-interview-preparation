/**
 * A copy of `obj` with `key` set to `value`. The input `obj` is never mutated.
 *
 * Spreading `obj` into a fresh `{}` copies its own enumerable properties into a new
 * object; the computed `[key]: value` then overwrites (or adds) that one entry. The
 * original stays exactly as it was — the caller's reference still points at the old data.
 */
export function withUpdatedField(obj, key, value) {
  return { ...obj, [key]: value }
}

/**
 * A new array equal to `arr` with `item` added at the end. `arr` is never mutated.
 *
 * `[...arr, item]` builds a brand-new array; unlike `arr.push(item)` (which mutates and
 * returns the new length) it leaves the caller's array untouched.
 */
export function appended(arr, item) {
  return [...arr, item]
}

/**
 * A new array equal to `arr` with the element at `index` removed. `arr` is never mutated.
 * An out-of-range index simply yields an unchanged copy.
 *
 * `filter` visits every element and keeps the ones whose position is not `index`,
 * returning a fresh array — unlike `arr.splice(index, 1)`, which mutates in place.
 */
export function removedAt(arr, index) {
  return arr.filter((_element, i) => i !== index)
}
