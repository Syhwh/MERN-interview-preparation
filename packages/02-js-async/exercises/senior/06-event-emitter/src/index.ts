// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A synchronous event emitter with Node-like semantics: snapshot dispatch,
 * remove-before-invoke `once`, the `'error'` convention, and string/symbol keys.
 *
 * See README.md for the full contract.
 */

type Listener = (...args: any[]) => void

export class Emitter {
  /**
   * Register `listener` for `event`.
   *
   * @returns Idempotent unsubscribe for exactly this registration.
   */
  on(event: string | symbol, listener: Listener): () => void {
    void event
    void listener
    throw new Error('Not implemented')
  }

  /**
   * Register `listener` to run at most once. Deregistered BEFORE it is invoked.
   *
   * @returns Idempotent unsubscribe for exactly this registration.
   */
  once(event: string | symbol, listener: Listener): () => void {
    void event
    void listener
    throw new Error('Not implemented')
  }

  /**
   * Remove ONE registration of `listener` (the most recently added match).
   */
  off(event: string | symbol, listener: Listener): this {
    void event
    void listener
    throw new Error('Not implemented')
  }

  /**
   * Invoke the listeners snapshotted at call time, in registration order.
   * `emit('error', err)` with no listeners throws `err`.
   *
   * @returns Whether there was at least one listener.
   */
  emit(event: string | symbol, ...args: any[]): boolean {
    void event
    void args
    throw new Error('Not implemented')
  }

  /**
   * @returns Current number of registrations for `event`.
   */
  listenerCount(event: string | symbol): number {
    void event
    throw new Error('Not implemented')
  }

  /**
   * Drop all listeners for `event`, or for every event when omitted.
   */
  removeAllListeners(event?: string | symbol): this {
    void event
    throw new Error('Not implemented')
  }

  /**
   * @returns Event keys that currently have listeners.
   */
  eventNames(): (string | symbol)[] {
    throw new Error('Not implemented')
  }
}
