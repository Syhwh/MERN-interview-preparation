import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useData } from '../src/index.js'

afterEach(cleanup)
afterEach(() => {
  vi.restoreAllMocks()
})

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

/** Flushes the microtask queue so settled promises propagate into React. */
async function flush() {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('normal cases', () => {
  it('starts in loading and transitions to success with the resolved data', async () => {
    const d = deferred<string>()
    const fetcher = vi.fn(() => d.promise)
    const { result } = renderHook(() => useData(fetcher, []))

    expect(result.current.status).toBe('loading')
    expect(fetcher).toHaveBeenCalledTimes(1)

    d.resolve('payload')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'payload' })
  })

  it('transitions to error when the fetcher rejects, carrying the reason', async () => {
    const d = deferred<string>()
    const boom = new Error('network down')
    const { result } = renderHook(() => useData(() => d.promise, []))

    d.reject(boom)
    await flush()
    expect(result.current).toMatchObject({ status: 'error', error: boom })
  })

  it('re-runs the fetcher and returns to loading when deps change', async () => {
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fetcher = vi.fn(() => deferreds[call++]!.promise)
    const { result, rerender } = renderHook(
      ({ id }) => useData(fetcher, [id]),
      { initialProps: { id: 1 } },
    )

    deferreds[0]!.resolve('first')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'first' })

    rerender({ id: 2 })
    expect(result.current.status).toBe('loading')
    expect(fetcher).toHaveBeenCalledTimes(2)

    deferreds[1]!.resolve('second')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'second' })
  })

  it('refetch() re-runs the fetcher, returning to loading then the new result', async () => {
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fetcher = vi.fn(() => deferreds[call++]!.promise)
    const { result } = renderHook(() => useData(fetcher, []))

    deferreds[0]!.resolve('one')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'one' })

    act(() => {
      result.current.refetch()
    })
    expect(result.current.status).toBe('loading')
    expect(fetcher).toHaveBeenCalledTimes(2)

    deferreds[1]!.resolve('two')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'two' })
  })

  it('keeps refetch referentially stable across renders', async () => {
    const { result, rerender } = renderHook(() =>
      useData(async () => 'x', []),
    )
    const first = result.current.refetch
    await flush()
    rerender()
    expect(result.current.refetch).toBe(first)
  })
})

describe('edge cases', () => {
  it('does not update state or warn after unmount when the fetcher settles late', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const d = deferred<string>()
    const { unmount } = renderHook(() => useData(() => d.promise, []))

    unmount()
    d.resolve('late') // settled OUTSIDE act — a leaked setState would warn here
    await d.promise
    await Promise.resolve()

    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('ignores a stale response after deps change (no overwrite of the new state)', async () => {
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fetcher = vi.fn(() => deferreds[call++]!.promise)
    const { result, rerender } = renderHook(
      ({ id }) => useData(fetcher, [id]),
      { initialProps: { id: 1 } },
    )

    rerender({ id: 2 }) // first call still in flight

    deferreds[1]!.resolve('new')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'new' })

    deferreds[0]!.resolve('stale') // arrives late, must be ignored
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'new' })
  })

  it('does not let a stale rejection clobber a newer success', async () => {
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fetcher = vi.fn(() => deferreds[call++]!.promise)
    const { result, rerender } = renderHook(
      ({ id }) => useData(fetcher, [id]),
      { initialProps: { id: 1 } },
    )

    rerender({ id: 2 })
    deferreds[1]!.resolve('fresh')
    await flush()

    deferreds[0]!.reject(new Error('stale failure'))
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'fresh' })
  })
})
