/**
 * Three everyday custom hooks. Small surfaces, correct semantics.
 */

/**
 * `useToggle(initial=false)` → `[value, toggle, setValue]`.
 * `toggle` flips the boolean; `setValue` sets it explicitly. Both are stable.
 */
export function useToggle(
  _initial = false,
): [boolean, () => void, (value: boolean) => void] {
  throw new Error('Not implemented')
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

/**
 * `useCounter(initial=0, { min, max })` → `{ count, inc, dec, reset }`.
 * `count` is always clamped to `[min, max]` (defaults: unbounded). The initial
 * value and `reset` target are clamped too.
 */
export function useCounter(
  _initial = 0,
  _options: CounterOptions = {},
): CounterControls {
  throw new Error('Not implemented')
}

/**
 * `useLocalStorage(key, initialValue, storage?)` → `[value, setValue]`.
 *
 * - Lazily reads the existing value from storage on first render (JSON-parsed),
 *   falling back to `initialValue` when the key is absent or the stored JSON is
 *   corrupt.
 * - `setValue` accepts a value or an updater `(prev) => next`, writes the
 *   JSON-serialized result back to storage, and updates state.
 * - `storage` defaults to `window.localStorage`; an injected `Storage` (e.g. a
 *   fake in tests) is used as-is.
 */
export function useLocalStorage<T>(
  _key: string,
  _initialValue: T,
  _storage?: Storage,
): [T, (value: T | ((prev: T) => T)) => void] {
  throw new Error('Not implemented')
}
