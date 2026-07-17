// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Reproduce `new Ctor(...args)`, `value instanceof Ctor`, and a pre-class
 * inheritance helper — all from scratch.
 *
 * See README.md for the full contract.
 */

type AnyFn = (...args: any[]) => any

/**
 * Reproduce `new Ctor(...args)`: correct prototype linkage and constructor
 * return-value semantics.
 *
 * @throws {TypeError} If `Ctor` is not a function.
 */
export function instantiate(Ctor: AnyFn, ...args: unknown[]): object {
  void Ctor
  void args
  throw new Error('Not implemented')
}

/**
 * Reproduce `value instanceof Ctor` by walking the prototype chain manually.
 *
 * @throws {TypeError} If `Ctor` is not callable or `Ctor.prototype` is not an object.
 */
export function myInstanceOf(value: unknown, Ctor: AnyFn): boolean {
  void value
  void Ctor
  throw new Error('Not implemented')
}

/**
 * Build a pre-class inheritance helper for `Parent`.
 *
 * @throws {TypeError} If `Parent` (or later `Child`) is not a function.
 */
export function createExtend(Parent: AnyFn): <C extends AnyFn>(Child: C) => C {
  void Parent
  throw new Error('Not implemented')
}
