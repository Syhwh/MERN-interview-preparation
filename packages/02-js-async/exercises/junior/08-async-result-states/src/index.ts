// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Model an async operation's states explicitly instead of juggling nulls.
 * See README.md for the full contract.
 */

/** A resource's state: not-yet / succeeded / failed. */
export type Result<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: unknown }

/** The "not started / in flight" state. */
export function loading(): { status: 'loading' } {
  // TODO: return the loading state object.
  throw new Error('Not implemented')
}

/**
 * Run `fetcher` and describe the outcome as a state object — NEVER throws.
 * A resolved value → success; a rejection → error carrying the ORIGINAL reason.
 */
export async function load<T>(
  fetcher: () => Promise<T>,
): Promise<{ status: 'success'; data: T } | { status: 'error'; error: unknown }> {
  // TODO: await fetcher() in a try/catch; success → { status:'success', data },
  // rejection → { status:'error', error } with the original error.
  void fetcher
  throw new Error('Not implemented')
}

/** True only in the success state (narrow with a type guard). */
export function isSuccess<T>(
  result: Result<T>,
): result is { status: 'success'; data: T } {
  // TODO: check result.status.
  void result
  throw new Error('Not implemented')
}

/** True only in the error state (narrow with a type guard). */
export function isError<T>(
  result: Result<T>,
): result is { status: 'error'; error: unknown } {
  // TODO: check result.status.
  void result
  throw new Error('Not implemented')
}
