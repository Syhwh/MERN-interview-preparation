// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A from-scratch Promise implementation: settle-once state machine, chainable
 * `.then`, strictly asynchronous handler delivery, and thenable adoption.
 *
 * Do NOT delegate to native Promise for state management. `queueMicrotask` is
 * the intended scheduling primitive. See README.md for the full contract.
 */
export class MyPromise {
  /**
   * @param {(resolve: (value?: unknown) => void, reject: (reason?: unknown) => void) => void} executor
   *   Runs synchronously. A synchronous throw rejects the promise.
   */
  constructor(executor) {
    throw new Error('Not implemented')
  }

  /**
   * @param {((value: unknown) => unknown) | null} [onFulfilled]
   * @param {((reason: unknown) => unknown) | null} [onRejected]
   * @returns {MyPromise} a new promise settled by the handler outcome.
   */
  then(onFulfilled, onRejected) {
    throw new Error('Not implemented')
  }

  /**
   * @param {(reason: unknown) => unknown} [onRejected]
   * @returns {MyPromise}
   */
  catch(onRejected) {
    throw new Error('Not implemented')
  }

  /**
   * @param {() => unknown} [onFinally] - Called with no arguments on either outcome.
   * @returns {MyPromise} passes the original value/reason through; `onFinally`'s own failure wins.
   */
  finally(onFinally) {
    throw new Error('Not implemented')
  }

  /**
   * @param {unknown} [value] - MyPromise instances pass through unchanged; thenables are adopted.
   * @returns {MyPromise}
   */
  static resolve(value) {
    throw new Error('Not implemented')
  }

  /**
   * @param {unknown} [reason]
   * @returns {MyPromise} a rejected promise (never unwraps, even for promises).
   */
  static reject(reason) {
    throw new Error('Not implemented')
  }
}
