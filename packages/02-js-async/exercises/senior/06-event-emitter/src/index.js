// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A synchronous event emitter with Node-like semantics: snapshot dispatch,
 * remove-before-invoke `once`, the `'error'` convention, and string/symbol keys.
 *
 * See README.md for the full contract.
 */
export class Emitter {
  /**
   * Register `listener` for `event`.
   *
   * @param {string | symbol} event
   * @param {(...args: any[]) => void} listener
   * @returns {() => void} Idempotent unsubscribe for exactly this registration.
   */
  on(event, listener) {
    throw new Error('Not implemented')
  }

  /**
   * Register `listener` to run at most once. Deregistered BEFORE it is invoked.
   *
   * @param {string | symbol} event
   * @param {(...args: any[]) => void} listener
   * @returns {() => void} Idempotent unsubscribe for exactly this registration.
   */
  once(event, listener) {
    throw new Error('Not implemented')
  }

  /**
   * Remove ONE registration of `listener` (the most recently added match).
   *
   * @param {string | symbol} event
   * @param {(...args: any[]) => void} listener
   * @returns {this}
   */
  off(event, listener) {
    throw new Error('Not implemented')
  }

  /**
   * Invoke the listeners snapshotted at call time, in registration order.
   * `emit('error', err)` with no listeners throws `err`.
   *
   * @param {string | symbol} event
   * @param {...any} args
   * @returns {boolean} Whether there was at least one listener.
   */
  emit(event, ...args) {
    throw new Error('Not implemented')
  }

  /**
   * @param {string | symbol} event
   * @returns {number} Current number of registrations for `event`.
   */
  listenerCount(event) {
    throw new Error('Not implemented')
  }

  /**
   * Drop all listeners for `event`, or for every event when omitted.
   *
   * @param {string | symbol} [event]
   * @returns {this}
   */
  removeAllListeners(event) {
    throw new Error('Not implemented')
  }

  /**
   * @returns {(string | symbol)[]} Event keys that currently have listeners.
   */
  eventNames() {
    throw new Error('Not implemented')
  }
}
