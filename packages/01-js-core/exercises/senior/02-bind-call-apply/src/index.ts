// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * Invoke `fn` with `this` set to `thisArg` and the given arguments — without
 * using the native `call`/`apply`/`bind` on `fn`.
 *
 * `thisArg` of null/undefined → `globalThis`; primitives are boxed.
 * See README.md for the full contract.
 */

type AnyFn = (...args: any[]) => any

/**
 * Invoke `fn` with `this` set to `thisArg` and the given arguments.
 *
 * @throws {TypeError} If `fn` is not a function.
 */
export function myCall(fn: AnyFn, thisArg: unknown, ...args: unknown[]): unknown {
  void fn
  void thisArg
  void args
  throw new Error('Not implemented')
}

/**
 * Like `myCall`, but arguments come as a single array (or array-like).
 * `argsArray` of null/undefined means "no arguments".
 *
 * @throws {TypeError} If `fn` is not a function.
 */
export function myApply(
  fn: AnyFn,
  thisArg: unknown,
  argsArray?: ArrayLike<unknown> | null,
): unknown {
  void fn
  void thisArg
  void argsArray
  throw new Error('Not implemented')
}

/**
 * Return a bound version of `fn`: calling it invokes `fn` with the bound
 * `thisArg` and `[...partial, ...later]`. Constructing it with `new` ignores
 * the bound `thisArg` and creates an instance of the original `fn`.
 *
 * @throws {TypeError} If `fn` is not a function.
 */
export function myBind(
  fn: AnyFn,
  thisArg: unknown,
  ...partial: unknown[]
): (...args: unknown[]) => unknown {
  void fn
  void thisArg
  void partial
  throw new Error('Not implemented')
}
