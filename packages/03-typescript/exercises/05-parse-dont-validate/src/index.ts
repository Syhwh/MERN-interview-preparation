/**
 * Parse, don't validate — a miniature zod.
 * See README.md for the full contract.
 */

/** Where the problem is (`path`) and what went wrong (`message`). */
export type Issue = {
  path: (string | number)[]
  message: string
}

/** Parsing never throws — it always returns a `Result`. */
export type Result<T> = { ok: true; value: T } | { ok: false; issues: Issue[] }

/** A schema parses `unknown` input into a `T`, reporting every issue found. */
export interface Schema<T> {
  parse(input: unknown): Result<T>
}

/**
 * What `optional()` returns. The `optional: true` marker exists at BOTH levels:
 * the type level (so `object`'s output type can make the property optional)
 * and the runtime level (so `object`'s parser can allow the key to be absent).
 */
export interface OptionalSchema<T> extends Schema<T | undefined> {
  readonly optional: true
}

/** Extract the parsed TypeScript type from a schema value. */
export type Infer<S> = never // TODO

type Shape = Record<string, Schema<unknown>>

/**
 * TODO: compute the parsed object type from a shape. Required keys stay
 * required; `optional(...)` keys become optional properties (`key?: T`).
 */
type ObjectOutput<S extends Shape> = never // TODO

export function str(): Schema<string> {
  throw new Error('Not implemented')
}

export function num(): Schema<number> {
  throw new Error('Not implemented')
}

export function bool(): Schema<boolean> {
  throw new Error('Not implemented')
}

export function literal<V extends string | number | boolean | null | undefined>(
  value: V,
): Schema<V> {
  throw new Error('Not implemented')
}

export function optional<T>(schema: Schema<T>): OptionalSchema<T> {
  throw new Error('Not implemented')
}

export function nullable<T>(schema: Schema<T>): Schema<T | null> {
  throw new Error('Not implemented')
}

export function object<S extends Shape>(shape: S): Schema<ObjectOutput<S>> {
  throw new Error('Not implemented')
}

export function array<T>(schema: Schema<T>): Schema<T[]> {
  throw new Error('Not implemented')
}

export function union<Ts extends unknown[]>(
  ...schemas: { [K in keyof Ts]: Schema<Ts[K]> }
): Schema<Ts[number]> {
  throw new Error('Not implemented')
}
