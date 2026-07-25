/**
 * The `name` field of `obj`, or `undefined` when there is no object or no name.
 *
 * `obj?.name` short-circuits: if `obj` is `null`/`undefined` the whole expression is
 * `undefined` instead of throwing "Cannot read properties of null". When `obj` is a real
 * object the `?.` behaves like a normal `.name` read.
 */
export function getName(obj) {
  return obj?.name
}

/**
 * The city inside `user.address`, safely — `undefined` if either link is missing.
 *
 * Optional chaining stops at the first `null`/`undefined` link: `user?.address?.city`
 * reads `city` only when both `user` and `user.address` exist, otherwise it is `undefined`.
 * A plain `user.address.city` would throw the moment `address` is absent.
 */
export function safeCity(user) {
  return user?.address?.city
}

/**
 * The own enumerable `[key, value]` pairs of `obj`, as an array.
 *
 * `Object.entries` returns a fresh array of two-element arrays in the object's own key
 * order — the same data a `for...in` on own keys would visit, but as a value you can map,
 * filter, or spread.
 */
export function entries(obj) {
  return Object.entries(obj)
}

/**
 * Whether `obj` has `k` as its OWN property (not one inherited from a prototype).
 *
 * `Object.hasOwn` answers "does this object itself carry this key" — it is `true` even when
 * the value is `undefined`, and `false` for inherited keys like `toString`. That is the
 * difference between `hasKey(o, 'toString')` (false) and `'toString' in o` (true).
 */
export function hasKey(obj, k) {
  return Object.hasOwn(obj, k)
}
