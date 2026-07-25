// @unsolved — delete this line to solve this exercise in TypeScript

/** A copy of `obj` with `key` set to `value`. The input `obj` must NOT be mutated. */
export function withUpdatedField<T extends Record<string, unknown>>(
  obj: T,
  key: string,
  value: unknown,
): Record<string, unknown> {
  // TODO: build and return a NEW object that copies obj's fields, then set `key` to
  // `value`. Do not assign onto `obj` itself.
  throw new Error('Not implemented')
}

/** A new array equal to `arr` with `item` added at the end. `arr` must NOT be mutated. */
export function appended<T>(arr: readonly T[], item: T): T[] {
  // TODO: return a NEW array with `item` on the end. `arr.push(...)` would mutate — avoid it.
  throw new Error('Not implemented')
}

/**
 * A new array equal to `arr` with the element at `index` removed. `arr` must NOT be
 * mutated. An out-of-range index yields an unchanged copy.
 */
export function removedAt<T>(arr: readonly T[], index: number): T[] {
  // TODO: return a NEW array containing every element except the one at `index`.
  // `arr.splice(...)` would mutate — avoid it.
  throw new Error('Not implemented')
}
