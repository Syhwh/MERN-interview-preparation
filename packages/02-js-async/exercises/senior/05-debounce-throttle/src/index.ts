// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Debounce and throttle: collapse bursts of calls into controlled invocations.
 *
 * See README.md for the full contract.
 */

type AnyFn = (...args: any[]) => any

export type Controlled<F extends AnyFn> = F & {
  cancel(): void
  flush(): ReturnType<F> | undefined
  pending(): boolean
}

export interface DebounceOptions {
  /** Invoke on the first call of a burst. */
  leading?: boolean
  /** Invoke after the burst goes quiet. */
  trailing?: boolean
  /** Guarantee an invocation at least this often. */
  maxWaitMs?: number
}

export interface ThrottleOptions {
  /** Invoke on the first call of a burst. */
  leading?: boolean
  /** Invoke once more after calls stop. */
  trailing?: boolean
}

/**
 * Debounce `fn`: collapse bursts of calls into controlled invocations.
 *
 * @param waitMs Quiet period that ends a burst.
 */
export function debounce<F extends AnyFn>(
  fn: F,
  waitMs: number,
  options: DebounceOptions = {},
): Controlled<F> {
  void fn
  void waitMs
  void options
  throw new Error('Not implemented')
}

/**
 * Throttle `fn`: invoke at most once per `waitMs` during constant calls.
 *
 * @param waitMs Minimum spacing between invocations.
 */
export function throttle<F extends AnyFn>(
  fn: F,
  waitMs: number,
  options: ThrottleOptions = {},
): Controlled<F> {
  void fn
  void waitMs
  void options
  throw new Error('Not implemented')
}
