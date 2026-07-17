/**
 * Generic classes — Box, Result, and a typed Map wrapper.
 * See README.md for the full contract.
 */

export class Box<T> {
  constructor(readonly value: T) {}

  get(): T {
    return this.value
  }

  map<U>(fn: (value: T) => U): Box<U> {
    return new Box(fn(this.value))
  }
}

export abstract class Result<T, E = Error> {
  static ok<T, E = Error>(value: T): Result<T, E> {
    return new Ok<T, E>(value)
  }

  static err<T = never, E = Error>(error: E): Result<T, E> {
    return new Err<T, E>(error)
  }

  abstract isOk(): this is Ok<T, E>
  abstract isErr(): this is Err<T, E>
  abstract map<U>(fn: (value: T) => U): Result<U, E>
  abstract unwrapOr(fallback: T): T
}

export class Ok<T, E = Error> extends Result<T, E> {
  readonly ok = true

  constructor(readonly value: T) {
    super()
  }

  override isOk(): this is Ok<T, E> {
    return true
  }

  override isErr(): this is Err<T, E> {
    return false
  }

  override map<U>(fn: (value: T) => U): Result<U, E> {
    return new Ok<U, E>(fn(this.value))
  }

  override unwrapOr(_fallback: T): T {
    return this.value
  }
}

export class Err<T = never, E = Error> extends Result<T, E> {
  readonly ok = false

  constructor(readonly error: E) {
    super()
  }

  override isOk(): this is Ok<T, E> {
    return false
  }

  override isErr(): this is Err<T, E> {
    return true
  }

  override map<U>(_fn: (value: T) => U): Result<U, E> {
    // Failure carries no success value to map — re-tag with the new success type.
    return new Err<U, E>(this.error)
  }

  override unwrapOr(fallback: T): T {
    return fallback
  }
}

export class TypedMap<K, V> {
  readonly #store = new Map<K, V>()

  set(key: K, value: V): this {
    this.#store.set(key, value)
    return this
  }

  get(key: K): V | undefined {
    return this.#store.get(key)
  }

  has(key: K): boolean {
    return this.#store.has(key)
  }

  delete(key: K): boolean {
    return this.#store.delete(key)
  }

  get size(): number {
    return this.#store.size
  }

  keys(): K[] {
    return [...this.#store.keys()]
  }

  values(): V[] {
    return [...this.#store.values()]
  }

  entries(): [K, V][] {
    return [...this.#store.entries()]
  }
}
