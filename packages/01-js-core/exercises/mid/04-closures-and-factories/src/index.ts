
/**
 * Closure and factory helpers. See README.md for the full contract.
 */

export interface Counter {
  inc(): number
  dec(): number
  reset(): number
  value(): number
}

export interface Toggle {
  toggle(): boolean
  value(): boolean
  set(v: unknown): boolean
}

/** A counter with encapsulated state. */
export function createCounter(start: number = 0, step: number = 1): Counter {
  let state = start

  return {
    inc: () => state = state + step,
    dec: () => state = state - step,
    reset: () => state = start,
    value: () => state

  }
}

/** Wrap `fn` so it runs only once; later calls return the cached first result. */
export function once<F extends (...args: any[]) => any>(
  fn: F,
): (...args: Parameters<F>) => ReturnType<F> {
  let hasBeenCalled = false
  let result: ReturnType<F>
  return function (this: ThisParameterType<F>, ...args: Parameters<F>) {
    if (hasBeenCalled) return result
    result = fn.apply(this, args)
    hasBeenCalled = true
    return result
  }
}

/** A boolean toggle with encapsulated state. */
export function createToggle(initial: boolean = false): Toggle {
  let storedValue = initial
  return {
    toggle: () => {
      storedValue = !storedValue
      return storedValue
    },
    set: (v) => {
      storedValue = Boolean(v)
      return storedValue
    },
    value: () => storedValue
  }
}
