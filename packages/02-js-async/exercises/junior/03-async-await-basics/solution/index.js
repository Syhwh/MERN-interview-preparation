/**
 * First steps with async/await: awaiting an injected fetch, chaining two awaits,
 * and seeing that an async function always hands back a promise.
 * See README.md for the full contract.
 */

/**
 * Await the fetched user and return its `name`.
 * See README.md for the full contract.
 */
export async function loadUserName(fetchUser) {
  const user = await fetchUser()
  return user.name
}

/**
 * Await the user, then the address for that user's id, and return the city.
 * See README.md for the full contract.
 */
export async function loadUserCity(fetchUser, fetchAddress) {
  const user = await fetchUser()
  const address = await fetchAddress(user.id)
  return address.city
}

/**
 * Return a promise for `value` — even when `value` is a plain synchronous value.
 * See README.md for the full contract.
 */
export async function alwaysAsync(value) {
  // An async function ALWAYS returns a promise; returning a plain value wraps it,
  // and returning a promise is unwrapped (awaited) by the async machinery.
  return value
}
