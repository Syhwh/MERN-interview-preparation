import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useCounter, useLocalStorage, useToggle } from '../src/index.js'

afterEach(cleanup)

/** A minimal in-memory Storage stand-in for deterministic tests. */
function fakeStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => {
      map.delete(k)
    },
    setItem: (k: string, v: string) => {
      map.set(k, String(v))
    },
  } as Storage
}

describe('normal cases', () => {
  it('useToggle flips between true and false', () => {
    const { result } = renderHook(() => useToggle())
    expect(result.current[0]).toBe(false)

    act(() => result.current[1]())
    expect(result.current[0]).toBe(true)

    act(() => result.current[1]())
    expect(result.current[0]).toBe(false)
  })

  it('useToggle respects the initial value and setValue', () => {
    const { result } = renderHook(() => useToggle(true))
    expect(result.current[0]).toBe(true)

    act(() => result.current[2](false))
    expect(result.current[0]).toBe(false)
  })

  it('useToggle returns a stable toggle across renders', () => {
    const { result, rerender } = renderHook(() => useToggle())
    const toggle = result.current[1]
    rerender()
    expect(result.current[1]).toBe(toggle)
  })

  it('useCounter increments and decrements (unbounded by default)', () => {
    const { result } = renderHook(() => useCounter())
    expect(result.current.count).toBe(0)

    act(() => result.current.inc())
    expect(result.current.count).toBe(1)

    act(() => {
      result.current.dec()
      result.current.dec()
    })
    expect(result.current.count).toBe(-1)
  })

  it('useCounter resets to the (clamped) initial value', () => {
    const { result } = renderHook(() => useCounter(3, { min: 0, max: 10 }))
    act(() => {
      result.current.inc()
      result.current.inc()
    })
    expect(result.current.count).toBe(5)

    act(() => result.current.reset())
    expect(result.current.count).toBe(3)
  })

  it('useLocalStorage reads an existing value from storage', () => {
    const storage = fakeStorage({ token: JSON.stringify('abc123') })
    const { result } = renderHook(() =>
      useLocalStorage('token', 'fallback', storage),
    )
    expect(result.current[0]).toBe('abc123')
  })

  it('useLocalStorage persists writes as JSON and updates state', () => {
    const storage = fakeStorage()
    const { result } = renderHook(() =>
      useLocalStorage<{ count: number }>('prefs', { count: 0 }, storage),
    )

    act(() => result.current[1]({ count: 5 }))

    expect(result.current[0]).toEqual({ count: 5 })
    expect(storage.getItem('prefs')).toBe(JSON.stringify({ count: 5 }))
  })

  it('useLocalStorage supports an updater function', () => {
    const storage = fakeStorage({ n: JSON.stringify(1) })
    const { result } = renderHook(() => useLocalStorage('n', 0, storage))

    act(() => result.current[1]((prev) => prev + 10))

    expect(result.current[0]).toBe(11)
    expect(storage.getItem('n')).toBe(JSON.stringify(11))
  })
})

describe('edge cases', () => {
  it('useCounter clamps at the max bound', () => {
    const { result } = renderHook(() => useCounter(4, { min: 0, max: 5 }))
    act(() => {
      result.current.inc()
      result.current.inc()
      result.current.inc()
    })
    expect(result.current.count).toBe(5)
  })

  it('useCounter clamps at the min bound', () => {
    const { result } = renderHook(() => useCounter(1, { min: 0, max: 5 }))
    act(() => {
      result.current.dec()
      result.current.dec()
      result.current.dec()
    })
    expect(result.current.count).toBe(0)
  })

  it('useCounter clamps an out-of-range initial value on mount', () => {
    const { result } = renderHook(() => useCounter(99, { min: 0, max: 5 }))
    expect(result.current.count).toBe(5)
  })

  it('useLocalStorage falls back to initialValue when the key is absent', () => {
    const storage = fakeStorage()
    const { result } = renderHook(() =>
      useLocalStorage('missing', 'default', storage),
    )
    expect(result.current[0]).toBe('default')
  })

  it('useLocalStorage falls back gracefully when the stored JSON is corrupt', () => {
    const storage = fakeStorage({ broken: '{not valid json' })
    const { result } = renderHook(() =>
      useLocalStorage('broken', 'safe', storage),
    )
    expect(result.current[0]).toBe('safe')
  })
})
