// @unsolved — delete this line to solve this exercise in JavaScript
/**
 * Use Node's built-in EventEmitter correctly: subclass it, respect the 'error'
 * convention, and bridge events to promises with events.once.
 *
 * See README.md for the full contract.
 */
import { EventEmitter } from 'node:events'

/**
 * @typedef {{ chunks: number }} DownloadResult
 */

/**
 * A download modeled as an EventEmitter. Emits 'start', 'progress', 'complete',
 * and 'error'.
 */
export class DownloadManager extends EventEmitter {
  /**
   * @param {number} totalChunks - Positive integer chunk count.
   * @param {{ maxListeners?: number }} [options]
   */
  constructor(totalChunks, options = {}) {
    super()
    throw new Error('Not implemented')
  }

  /**
   * Emit 'start' with the total chunk count.
   * @returns {this}
   */
  begin() {
    throw new Error('Not implemented')
  }

  /**
   * Record one received chunk; emit 'progress' (integer percent) and, on the
   * last chunk, 'complete' with the result.
   * @returns {number} the integer percent complete after this chunk
   */
  advance() {
    throw new Error('Not implemented')
  }

  /**
   * Emit 'error' with `err`. With no 'error' listener this throws (Node convention).
   * @param {Error} err
   * @returns {this}
   */
  fail(err) {
    throw new Error('Not implemented')
  }
}

/**
 * Resolve when `manager` emits 'complete', with that event's payload. Built on
 * `events.once`, so it rejects if the download emits 'error' first.
 *
 * @param {DownloadManager} manager
 * @returns {Promise<DownloadResult>}
 */
export function waitForComplete(manager) {
  throw new Error('Not implemented')
}
