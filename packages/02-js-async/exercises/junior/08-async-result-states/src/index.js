// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Model an async operation's states explicitly instead of juggling nulls.
 * See README.md for the full contract.
 */

/**
 * The "not started / in flight" state.
 * @returns {{ status: 'loading' }}
 */
export function loading() {
  // TODO: return the loading state object.
  throw new Error('Not implemented')
}

/**
 * Run `fetcher` and describe the outcome as a state object — NEVER throws.
 * A resolved value → success; a rejection → error carrying the ORIGINAL reason.
 *
 * @template T
 * @param {() => Promise<T>} fetcher
 * @returns {Promise<{ status: 'success', data: T } | { status: 'error', error: unknown }>}
 */
export async function load(fetcher) {
  // TODO: await fetcher() in a try/catch; success → { status:'success', data },
  // rejection → { status:'error', error } with the original error.
  void fetcher
  throw new Error('Not implemented')
}

/**
 * True only in the success state.
 * @param {{ status: string }} result
 * @returns {boolean}
 */
export function isSuccess(result) {
  // TODO: check result.status.
  void result
  throw new Error('Not implemented')
}

/**
 * True only in the error state.
 * @param {{ status: string }} result
 * @returns {boolean}
 */
export function isError(result) {
  // TODO: check result.status.
  void result
  throw new Error('Not implemented')
}
