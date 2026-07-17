import { useCallback, useState } from 'react'

export function useToggle(
  initial = false,
): [boolean, () => void, (value: boolean) => void] {
  const [value, setValue] = useState(initial)
  const toggle = useCallback(() => setValue((v) => !v), [])
  // `setValue` from useState is already stable and accepts a plain boolean.
  return [value, toggle, setValue]
}

export interface CounterOptions {
  min?: number
  max?: number
}

export interface CounterControls {
  count: number
  inc: () => void
  dec: () => void
  reset: () => void
}

export function useCounter(
  initial = 0,
  options: CounterOptions = {},
): CounterControls {
  const { min = -Infinity, max = Infinity } = options

  const clamp = useCallback(
    (n: number) => Math.min(max, Math.max(min, n)),
    [min, max],
  )

  // Clamp the initial value once, lazily.
  const [count, setCount] = useState(() => clamp(initial))

  const inc = useCallback(() => setCount((c) => clamp(c + 1)), [clamp])
  const dec = useCallback(() => setCount((c) => clamp(c - 1)), [clamp])
  const reset = useCallback(() => setCount(clamp(initial)), [clamp, initial])

  return { count, inc, dec, reset }
}

function defaultStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    // Accessing localStorage can throw (privacy modes, disabled storage).
    return undefined
  }
}

function readValue<T>(
  storage: Storage | undefined,
  key: string,
  initialValue: T,
): T {
  if (!storage) return initialValue
  const raw = storage.getItem(key)
  if (raw === null) return initialValue
  try {
    return JSON.parse(raw) as T
  } catch {
    // Corrupt JSON in storage → fall back rather than crash the render.
    return initialValue
  }
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  storage?: Storage,
): [T, (value: T | ((prev: T) => T)) => void] {
  const store = storage ?? defaultStorage()

  const [value, setValue] = useState<T>(() =>
    readValue(store, key, initialValue),
  )

  const setStored = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved =
          typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        try {
          store?.setItem(key, JSON.stringify(resolved))
        } catch {
          // Ignore write failures (quota exceeded, storage disabled) — the
          // in-memory state still updates so the UI stays responsive.
        }
        return resolved
      })
    },
    [store, key],
  )

  return [value, setStored]
}
