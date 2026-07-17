/**
 * The state exposed by `useData` — a discriminated union so `data` and `error`
 * can never be present in the wrong status.
 */
export type DataState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: unknown }

export type UseDataResult<T> = DataState<T> & { refetch: () => void }

/**
 * Runs `fetcher` on mount and whenever `deps` change, exposing the result as a
 * discriminated status plus a stable `refetch()`.
 *
 * Contract (see README.md):
 * - Status starts at `'loading'`, then becomes `'success'` with `data` or
 *   `'error'` with the rejection reason.
 * - When `deps` change (or `refetch` is called), it re-runs and returns to
 *   `'loading'`.
 * - A stale or post-unmount settlement must NOT update state — a simple
 *   per-run "active" flag guards the state writes.
 * - `refetch` is referentially stable across renders.
 */
export function useData<T>(
  _fetcher: () => Promise<T>,
  _deps: unknown[],
): UseDataResult<T> {
  throw new Error('Not implemented')
}
