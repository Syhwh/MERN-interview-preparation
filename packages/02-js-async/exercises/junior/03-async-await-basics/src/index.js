// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * First steps with async/await. See README.md for the full contract.
 */

/**
 * Await the fetched user and return its `name`.
 *
 * @param {() => Promise<{ id: number, name: string }>} fetchUser
 * @returns {Promise<string>}
 */
export async function loadUserName(fetchUser) {
  // TODO: await fetchUser(), then return the user's `name` field.
  void fetchUser
  throw new Error('Not implemented')
}

/**
 * Await the user, then the address for that user's id, and return the city.
 *
 * @param {() => Promise<{ id: number }>} fetchUser
 * @param {(id: number) => Promise<{ city: string }>} fetchAddress
 * @returns {Promise<string>}
 */
export async function loadUserCity(fetchUser, fetchAddress) {
  // TODO: await the user; then await fetchAddress(user.id); return address.city.
  void fetchUser
  void fetchAddress
  throw new Error('Not implemented')
}

/**
 * Return a promise for `value` — even when `value` is a plain synchronous value.
 *
 * @template T
 * @param {T} value
 * @returns {Promise<Awaited<T>>}
 */
export async function alwaysAsync(value) {
  // TODO: just return `value`. Because this function is `async`, the returned
  // value is automatically wrapped in a promise (and a promise value is unwrapped).
  void value
  throw new Error('Not implemented')
}
