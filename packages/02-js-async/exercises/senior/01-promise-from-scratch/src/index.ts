// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A from-scratch Promise implementation: settle-once state machine, chainable
 * `.then`, strictly asynchronous handler delivery, and thenable adoption.
 *
 * Do NOT delegate to native Promise for state management. `queueMicrotask` is
 * the intended scheduling primitive. See README.md for the full contract.
 */
export class MyPromise {
  /**
   * @param executor Runs synchronously. A synchronous throw rejects the promise.
   */
  constructor(
    executor: (
      resolve: (value?: unknown) => void,
      reject: (reason?: unknown) => void,
    ) => void,
  ) {
    void executor
    throw new Error('Not implemented')
  }

  /**
   * @returns a new promise settled by the handler outcome.
   */
  then(
    onFulfilled?: ((value: unknown) => unknown) | null,
    onRejected?: ((reason: unknown) => unknown) | null,
  ): MyPromise {
    void onFulfilled
    void onRejected
    throw new Error('Not implemented')
  }

  catch(onRejected?: (reason: unknown) => unknown): MyPromise {
    void onRejected
    throw new Error('Not implemented')
  }

  /**
   * @param onFinally Called with no arguments on either outcome.
   */
  finally(onFinally?: () => unknown): MyPromise {
    void onFinally
    throw new Error('Not implemented')
  }

  /**
   * @param value MyPromise instances pass through unchanged; thenables are adopted.
   */
  static resolve(value?: unknown): MyPromise {
    void value
    throw new Error('Not implemented')
  }

  /**
   * @returns a rejected promise (never unwraps, even for promises).
   */
  static reject(reason?: unknown): MyPromise {
    void reason
    throw new Error('Not implemented')
  }
}
