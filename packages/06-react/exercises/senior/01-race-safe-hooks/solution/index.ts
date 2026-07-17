import { useCallback, useEffect, useState } from 'react'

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
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    // Any change to value OR delay lands here: the previous timer was just
    // cleared by this effect's cleanup, so the debounce window restarts.
    const id = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(id)
  }, [value, delayMs])

  return debounced
}

/**
 * Runs `fn` on mount and whenever `deps` change, exposing the result as a
 * discriminated status plus a stable `reload()`.
 */
export function useAsync<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
): UseAsyncResult<T> {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' })
  // Bumping runId re-runs the effect below — reload IS a deps change, so
  // abort/ignore/re-invoke all share one code path.
  const [runId, setRunId] = useState(0)

  const reload = useCallback(() => {
    setRunId((n) => n + 1)
  }, [])

  useEffect(() => {
    // Each effect run owns its controller and its `cancelled` flag. Cleanup
    // (deps change, reload, unmount) flips the flag and aborts — after that,
    // whatever this run's promise does is a no-op. That closure scoping is
    // the entire race-safety story: a stale run cannot see fresh state.
    const controller = new AbortController()
    let cancelled = false

    setState({ status: 'loading' })
    ;(async () => {
      try {
        // `await fn(...)` inside try/catch converges sync throws and
        // rejections onto the same error path.
        const data = await fn(controller.signal)
        if (!cancelled) setState({ status: 'success', data })
      } catch (error) {
        if (!cancelled) setState({ status: 'error', error })
      }
    })()

    return () => {
      cancelled = true
      controller.abort()
    }
    // `fn` is intentionally excluded: callers pass inline closures and `deps`
    // is the invalidation contract (same convention as useEffect itself).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, runId])

  return { ...state, reload }
}
