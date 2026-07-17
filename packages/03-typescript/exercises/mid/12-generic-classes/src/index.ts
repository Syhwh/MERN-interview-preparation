/**
 * Generic classes — Box, Result, and a typed Map wrapper.
 * See README.md for the full contract.
 */

/** A single-value container you can read and transform. */
export class Box<T> {
  constructor(readonly value: T) {}

  /** The wrapped value. */
  get(): T {
    throw new Error('Not implemented')
  }

  /** Transforms the value, producing a new `Box` of the mapped type. */
  map<U>(fn: (value: T) => U): Box<U> {
    throw new Error('Not implemented')
  }
}

/**
 * A success-or-failure value. Construct with `Result.ok` / `Result.err`;
 * narrow with `isOk`.
 */
export abstract class Result<T, E = Error> {
  /** Wraps a success value. */
  static ok<T, E = Error>(value: T): Result<T, E> {
    return new Ok<T, E>(value)
  }

  /** Wraps a failure value. */
  static err<T = never, E = Error>(error: E): Result<T, E> {
    return new Err<T, E>(error)
  }

  /** Type guard: true (and narrows to `Ok`) when this is a success. */
  abstract isOk(): this is Ok<T, E>

  /** Type guard: true (and narrows to `Err`) when this is a failure. */
  abstract isErr(): this is Err<T, E>

  /** Transforms the success value; failures pass through untouched. */
  abstract map<U>(fn: (value: T) => U): Result<U, E>

  /** The success value, or `fallback` on failure. */
  abstract unwrapOr(fallback: T): T
}

/** The success arm of `Result`. */
export class Ok<T, E = Error> extends Result<T, E> {
  readonly ok = true

  constructor(readonly value: T) {
    super()
  }

  override isOk(): this is Ok<T, E> {
    throw new Error('Not implemented')
  }

  override isErr(): this is Err<T, E> {
    throw new Error('Not implemented')
  }

  override map<U>(fn: (value: T) => U): Result<U, E> {
    throw new Error('Not implemented')
  }

  override unwrapOr(fallback: T): T {
    throw new Error('Not implemented')
  }
}

/** The failure arm of `Result`. */
export class Err<T = never, E = Error> extends Result<T, E> {
  readonly ok = false

  constructor(readonly error: E) {
    super()
  }

  override isOk(): this is Ok<T, E> {
    throw new Error('Not implemented')
  }

  override isErr(): this is Err<T, E> {
    throw new Error('Not implemented')
  }

  override map<U>(fn: (value: T) => U): Result<U, E> {
    throw new Error('Not implemented')
  }

  override unwrapOr(fallback: T): T {
    throw new Error('Not implemented')
  }
}

/** A thin, type-safe wrapper over the native `Map`. */
export class TypedMap<K, V> {
  set(key: K, value: V): this {
    throw new Error('Not implemented')
  }

  get(key: K): V | undefined {
    throw new Error('Not implemented')
  }

  has(key: K): boolean {
    throw new Error('Not implemented')
  }

  delete(key: K): boolean {
    throw new Error('Not implemented')
  }

  get size(): number {
    throw new Error('Not implemented')
  }

  keys(): K[] {
    throw new Error('Not implemented')
  }

  values(): V[] {
    throw new Error('Not implemented')
  }

  entries(): [K, V][] {
    throw new Error('Not implemented')
  }
}
