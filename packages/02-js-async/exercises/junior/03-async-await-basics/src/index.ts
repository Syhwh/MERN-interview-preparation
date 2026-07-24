// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * First steps with async/await. See README.md for the full contract.
 */

/**
 * Await the fetched user and return its `name`.
 */
export async function loadUserName(
  fetchUser: () => Promise<{ id: number; name: string }>,
): Promise<string> {
  // TODO: await fetchUser(), then return the user's `name` field.
  void fetchUser
  throw new Error('Not implemented')
}

/**
 * Await the user, then the address for that user's id, and return the city.
 */
export async function loadUserCity(
  fetchUser: () => Promise<{ id: number }>,
  fetchAddress: (id: number) => Promise<{ city: string }>,
): Promise<string> {
  // TODO: await the user; then await fetchAddress(user.id); return address.city.
  void fetchUser
  void fetchAddress
  throw new Error('Not implemented')
}

/**
 * Return a promise for `value` — even when `value` is a plain synchronous value.
 */
export async function alwaysAsync<T>(value: T): Promise<Awaited<T>> {
  // TODO: just return `value`. Because this function is `async`, the returned
  // value is automatically wrapped in a promise (and a promise value is unwrapped).
  void value
  throw new Error('Not implemented')
}
