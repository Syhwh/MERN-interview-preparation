/**
 * Model an async operation's states explicitly instead of juggling nulls.
 * See README.md for the full contract.
 */

/**
 * The "not started / in flight" state.
 */
export function loading() {
  return { status: 'loading' }
}

/**
 * Run `fetcher` and describe the outcome as a state object — never throws.
 * A resolved value becomes a success state; a rejection becomes an error state
 * carrying the ORIGINAL reason.
 */
export async function load(fetcher) {
  try {
    const data = await fetcher()
    return { status: 'success', data }
  } catch (error) {
    return { status: 'error', error }
  }
}

/** True only in the success state (and narrows the type in TS). */
export function isSuccess(result) {
  return result.status === 'success'
}

/** True only in the error state (and narrows the type in TS). */
export function isError(result) {
  return result.status === 'error'
}
