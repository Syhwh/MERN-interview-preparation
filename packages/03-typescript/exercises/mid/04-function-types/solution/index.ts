/**
 * A Node-style callback: called with an error, or with `(null, value)` on success.
 * The optional `value` reflects that a failure call carries no value.
 */
export type Callback<T> = (err: Error | null, value?: T) => void

/**
 * A handler that receives a single event payload of type `T` and returns nothing.
 */
export type EventHandler<T> = (event: T) => void

/**
 * Parse a value into a `Date`. A string goes through `Date`'s string parser; a number
 * is epoch milliseconds. Either way, an unrepresentable date (`NaN` time) throws
 * rather than silently returning an `Invalid Date`.
 *
 * The two public overloads pin the input to exactly `string` or `number`; the
 * implementation signature (their union) stays private.
 */
export function parseInput(x: string): Date
export function parseInput(x: number): Date
export function parseInput(x: string | number): Date {
  const date = new Date(x)
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Cannot parse into a Date: ${JSON.stringify(x)}`)
  }
  return date
}
