// @unsolved — delete this line to solve this exercise in TypeScript
/**
 * A minimal synchronous event emitter built from scratch (no node:events).
 *
 * See README.md for the full contract.
 */

/** A registered event handler. */
export type Listener = (...args: any[]) => void

/** Removes the registration it was returned for; idempotent. */
export type Unsubscribe = () => void

export class EventEmitter {
  /** Register `listener` for `event`. Returns an idempotent unsubscribe function. */
  on(event: string, listener: Listener): Unsubscribe {
    void event
    void listener
    throw new Error('Not implemented')
  }

  /** Register `listener` to fire at most once for `event`. */
  once(event: string, listener: Listener): Unsubscribe {
    void event
    void listener
    throw new Error('Not implemented')
  }

  /** Remove one registration of `listener` for `event`. */
  off(event: string, listener: Listener): this {
    void event
    void listener
    throw new Error('Not implemented')
  }

  /** Invoke every listener for `event`; returns whether any listener existed. */
  emit(event: string, ...args: unknown[]): boolean {
    void event
    void args
    throw new Error('Not implemented')
  }

  /** Current registration count for `event`. */
  listenerCount(event: string): number {
    void event
    throw new Error('Not implemented')
  }

  /** Remove all listeners for `event`, or for every event when omitted. */
  removeAllListeners(event?: string): this {
    void event
    throw new Error('Not implemented')
  }
}
