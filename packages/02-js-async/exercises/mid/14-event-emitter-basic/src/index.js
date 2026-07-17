// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * A minimal synchronous event emitter built from scratch (no node:events).
 *
 * See README.md for the full contract.
 */
export class EventEmitter {
  /**
   * Register `listener` for `event`. Returns an idempotent unsubscribe function.
   *
   * @param {string} event
   * @param {(...args: any[]) => void} listener
   * @returns {() => void} unsubscribe
   */
  on(event, listener) {
    throw new Error('Not implemented')
  }

  /**
   * Register `listener` to fire at most once for `event`. Returns an unsubscribe
   * function (works even before the listener fires).
   *
   * @param {string} event
   * @param {(...args: any[]) => void} listener
   * @returns {() => void} unsubscribe
   */
  once(event, listener) {
    throw new Error('Not implemented')
  }

  /**
   * Remove one registration of `listener` for `event`.
   *
   * @param {string} event
   * @param {(...args: any[]) => void} listener
   * @returns {this}
   */
  off(event, listener) {
    throw new Error('Not implemented')
  }

  /**
   * Invoke every listener for `event` synchronously, in registration order.
   *
   * @param {string} event
   * @param {...any} args
   * @returns {boolean} whether there was at least one listener
   */
  emit(event, ...args) {
    throw new Error('Not implemented')
  }

  /**
   * @param {string} event
   * @returns {number} current registration count for `event`
   */
  listenerCount(event) {
    throw new Error('Not implemented')
  }

  /**
   * Remove all listeners for `event`, or for every event when `event` is omitted.
   *
   * @param {string} [event]
   * @returns {this}
   */
  removeAllListeners(event) {
    throw new Error('Not implemented')
  }
}
