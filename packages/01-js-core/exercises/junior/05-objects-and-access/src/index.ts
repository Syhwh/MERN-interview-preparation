// @unsolved — delete this line to solve this exercise in TypeScript

/** The `name` field of `obj`, or `undefined` when there is no object or no name. */
export function getName(obj: { name?: string } | null | undefined): string | undefined {
  // TODO: return obj's `name` WITHOUT throwing when obj is null/undefined.
  // Reach for optional chaining (`?.`) so a missing object becomes `undefined`.
  throw new Error('Not implemented')
}

/** The city inside `user.address`, safely — `undefined` if either link is missing. */
export function safeCity(
  user: { address?: { city?: string } } | null | undefined,
): string | undefined {
  // TODO: read the nested city. Chain optional access through both `user` and `address`
  // so an absent link yields `undefined` instead of a "Cannot read properties" error.
  throw new Error('Not implemented')
}

/** The own enumerable `[key, value]` pairs of `obj`, as an array. */
export function entries(obj: Record<string, unknown>): Array<[string, unknown]> {
  // TODO: return the key/value pairs of `obj`. There is a single built-in on `Object`
  // that produces exactly this shape.
  throw new Error('Not implemented')
}

/** Whether `obj` has `k` as its OWN property (not one inherited from a prototype). */
export function hasKey(obj: object, k: string): boolean {
  // TODO: report whether `k` is an OWN key of `obj`. `k in obj` would also see inherited
  // keys like `toString` — you want the own-property check instead.
  throw new Error('Not implemented')
}
