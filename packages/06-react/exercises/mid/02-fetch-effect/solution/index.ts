import { useCallback, useEffect, useState } from 'react'

export type DataState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: unknown }

export type UseDataResult<T> = DataState<T> & { refetch: () => void }

export function useData<T>(
  fetcher: () => Promise<T>,
  deps: unknown[],
): UseDataResult<T> {
  const [state, setState] = useState<DataState<T>>({ status: 'loading' })
  // Bumping reloadId re-runs the effect below, so refetch is just a deps change:
  // one code path handles mount, deps change, and manual refetch.
  const [reloadId, setReloadId] = useState(0)

  const refetch = useCallback(() => {
    setReloadId((n) => n + 1)
  }, [])

  useEffect(() => {
    // Each effect run owns an `active` flag captured in its closure. Cleanup
    // (deps change, refetch, unmount) flips it, and every state write is guarded
    // by it — so a stale or post-unmount settlement is a silent no-op. That is
    // the whole "ignore late responses" story: no isMounted global, no ref.
    let active = true

    setState({ status: 'loading' })
    fetcher()
      .then((data) => {
        if (active) setState({ status: 'success', data })
      })
      .catch((error: unknown) => {
        if (active) setState({ status: 'error', error })
      })

    return () => {
      active = false
    }
    // `fetcher` is intentionally excluded: callers pass inline closures, and
    // `deps` is the invalidation contract, exactly like useEffect's own array.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadId])

  return { ...state, refetch }
}
