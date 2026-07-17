import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAsync, useDebouncedValue } from '../src/index.js'

afterEach(cleanup)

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
  })
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('normal cases', () => {
  it('useDebouncedValue returns the initial value immediately', () => {
    const { result } = renderHook(() => useDebouncedValue('hello', 300))
    expect(result.current).toBe('hello')
  })

  it('useDebouncedValue propagates a change only after delayMs of silence', () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: 'a' } },
    )

    rerender({ value: 'b' })
    expect(result.current).toBe('a')

    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(result.current).toBe('a')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('b')
  })

  it('useDebouncedValue restarts the timer on rapid changes — intermediates never surface', () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: 'a' } },
    )

    rerender({ value: 'ab' })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    rerender({ value: 'abc' })
    act(() => {
      vi.advanceTimersByTime(299)
    })
    expect(result.current).toBe('a') // still nothing — window restarted

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('abc') // only the final value lands
  })

  it('useAsync starts loading and transitions to success with the resolved data', async () => {
    const d = deferred<string>()
    const fn = vi.fn((_signal: AbortSignal) => d.promise)
    const { result } = renderHook(() => useAsync(fn, []))

    expect(result.current.status).toBe('loading')
    expect(fn).toHaveBeenCalledTimes(1)

    d.resolve('payload')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'payload' })
  })

  it('useAsync transitions to error when the promise rejects', async () => {
    const d = deferred<string>()
    const boom = new Error('boom')
    const { result } = renderHook(() => useAsync(() => d.promise, []))

    d.reject(boom)
    await flush()
    expect(result.current).toMatchObject({ status: 'error', error: boom })
  })

  it('reload() re-runs fn, returning to loading and then the new result', async () => {
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fn = vi.fn(() => deferreds[call++]!.promise)
    const { result } = renderHook(() => useAsync(fn, []))

    deferreds[0]!.resolve('one')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'one' })

    act(() => {
      result.current.reload()
    })
    expect(result.current.status).toBe('loading')
    expect(fn).toHaveBeenCalledTimes(2)

    deferreds[1]!.resolve('two')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'two' })
  })

  it('reload is referentially stable across renders', async () => {
    const { result, rerender } = renderHook(() => useAsync(async () => 'x', []))
    const first = result.current.reload
    await flush()
    rerender()
    expect(result.current.reload).toBe(first)
  })
})

describe('edge cases', () => {
  it('an old promise resolving AFTER the new one does not overwrite state', async () => {
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fn = vi.fn(() => deferreds[call++]!.promise)
    const { result, rerender } = renderHook(
      ({ dep }) => useAsync(fn, [dep]),
      { initialProps: { dep: 1 } },
    )

    rerender({ dep: 2 }) // old call still in flight

    deferreds[1]!.resolve('new')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'new' })

    deferreds[0]!.resolve('old') // stale settlement, out of order
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'new' })
  })

  it('an old promise rejecting after a newer success leaves success untouched', async () => {
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fn = vi.fn(() => deferreds[call++]!.promise)
    const { result, rerender } = renderHook(
      ({ dep }) => useAsync(fn, [dep]),
      { initialProps: { dep: 1 } },
    )

    rerender({ dep: 2 })
    deferreds[1]!.resolve('fresh')
    await flush()

    deferreds[0]!.reject(new Error('stale failure'))
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'fresh' })
  })

  it('aborts the previous invocation signal when deps change', async () => {
    const signals: AbortSignal[] = []
    const fn = vi.fn((signal: AbortSignal) => {
      signals.push(signal)
      return new Promise<string>(() => {}) // never settles
    })
    const { rerender } = renderHook(({ dep }) => useAsync(fn, [dep]), {
      initialProps: { dep: 1 },
    })

    rerender({ dep: 2 })
    expect(signals[0]!.aborted).toBe(true)
    expect(signals[1]!.aborted).toBe(false)
  })

  it('aborts the in-flight signal on unmount', () => {
    const signals: AbortSignal[] = []
    const { unmount } = renderHook(() =>
      useAsync((signal) => {
        signals.push(signal)
        return new Promise<string>(() => {})
      }, []),
    )

    unmount()
    expect(signals[0]!.aborted).toBe(true)
  })

  it('a promise settling after unmount updates nothing and logs no warnings', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const d = deferred<string>()
    const { unmount } = renderHook(() => useAsync(() => d.promise, []))

    unmount()
    d.resolve('late') // deliberately settled OUTSIDE act — a leaked setState
    await d.promise //   would trigger a "not wrapped in act" console.error
    await Promise.resolve()

    expect(errorSpy).not.toHaveBeenCalled()
  })

  it('reload() aborts the in-flight call and only the new result lands', async () => {
    const signals: AbortSignal[] = []
    const deferreds = [deferred<string>(), deferred<string>()]
    let call = 0
    const fn = vi.fn((signal: AbortSignal) => {
      signals.push(signal)
      return deferreds[call++]!.promise
    })
    const { result } = renderHook(() => useAsync(fn, []))

    act(() => {
      result.current.reload()
    })
    expect(signals[0]!.aborted).toBe(true)
    expect(fn).toHaveBeenCalledTimes(2)

    deferreds[1]!.resolve('reloaded')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'reloaded' })

    deferreds[0]!.resolve('stale')
    await flush()
    expect(result.current).toMatchObject({ status: 'success', data: 'reloaded' })
  })

  it('a synchronous throw from fn becomes the error state', async () => {
    const boom = new Error('sync boom')
    const fn = vi.fn((_signal: AbortSignal): Promise<string> => {
      throw boom
    })
    const { result } = renderHook(() => useAsync(fn, []))

    await flush()
    expect(result.current).toMatchObject({ status: 'error', error: boom })
  })

  it('changing delayMs mid-flight restarts the debounce with the new delay', () => {
    vi.useFakeTimers()
    const { result, rerender } = renderHook(
      ({ value, delay }) => useDebouncedValue(value, delay),
      { initialProps: { value: 'a', delay: 300 } },
    )

    rerender({ value: 'b', delay: 300 })
    act(() => {
      vi.advanceTimersByTime(200)
    })
    rerender({ value: 'b', delay: 500 }) // delay change restarts the window

    act(() => {
      vi.advanceTimersByTime(499)
    })
    expect(result.current).toBe('a')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current).toBe('b')
  })

  it('unmounting clears the pending debounce timer', () => {
    vi.useFakeTimers()
    const { rerender, unmount } = renderHook(
      ({ value }) => useDebouncedValue(value, 300),
      { initialProps: { value: 'a' } },
    )

    rerender({ value: 'b' }) // timer pending
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
