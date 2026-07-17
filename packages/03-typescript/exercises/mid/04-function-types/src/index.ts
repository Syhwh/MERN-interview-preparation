/**
 * A Node-style callback: called with an error, or with `(null, value)` on success.
 * TODO: type this as a function `(err: Error | null, value?: T) => void`.
 */
export type Callback<T> = never // TODO

/**
 * A handler that receives a single event payload of type `T` and returns nothing.
 * TODO: type this as a function `(event: T) => void`.
 */
export type EventHandler<T> = never // TODO

/**
 * Parse a value into a `Date`. Overloaded: a string is parsed as a date string, a
 * number is treated as epoch milliseconds. Throws on an unparseable input.
 */
export function parseInput(x: string): Date
export function parseInput(x: number): Date
export function parseInput(x: string | number): Date {
  throw new Error('Not implemented')
}
