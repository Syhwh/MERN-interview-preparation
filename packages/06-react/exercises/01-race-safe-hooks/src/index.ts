/**
 * The async state exposed by `useAsync` — a discriminated union so `data` and
 * `error` can never drift out of sync with `status`.
 */
export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: unknown }

export type UseAsyncResult<T> = AsyncState<T> & { reload: () => void }

/**
 * Returns `value` only after it has stopped changing for `delayMs`.
 *
 * - The initial value is returned immediately on first render.
 * - A change before the delay elapses restarts the timer (intermediate values
 *   never surface). Changing `delayMs` mid-flight restarts with the new delay.
 * - The pending timer is cleared on unmount and on every value/delay change.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  throw new Error('Not implemented')
}

/**
 * Runs `fn` on mount and whenever `deps` change, exposing the result as a
 * discriminated status plus a stable `reload()`.
 *
 * Contract (see README.md for the full list):
 * - Race-safe: an older invocation's settlement never overwrites newer state.
 * - Each invocation gets its own AbortSignal, aborted on deps change,
 *   `reload()`, and unmount.
 * - No state updates after unmount.
 * - A synchronous throw from `fn` becomes the `'error'` state.
 */
export function useAsync<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
): UseAsyncResult<T> {
  throw new Error('Not implemented')
}
